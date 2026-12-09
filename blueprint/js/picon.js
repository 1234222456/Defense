/* 파츠 그림 (작업대 무기 조립 칸 · 보유 파츠). 총 파츠 = 손에 드는 3D 총 모델에서 그 파츠만, 마법 자루·정령 = 게임 모델,
   마법 사출·코어 = 모델이 없어 원소 색 도트 아이콘. 한 번 찍은 그림은 (id,등급)별로 저장 */
window.PICON=(function(){'use strict';
const W0=96,H0=64,cache=new Map();let R=null,S=null,C=null;
const ECOL={fire:'#ff7a30',ice:'#8fd8ff',bolt:'#c890ff',summonc:'#9fd27a'};
function init(){if(R)return true;try{R=new THREE.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});}catch(e){return false;}
  R.setPixelRatio(1);R.setSize(W0,H0);S=new THREE.Scene();S.add(new THREE.AmbientLight(0xffffff,.75));const d=new THREE.DirectionalLight(0xffffff,.6);d.position.set(.4,1,.8);S.add(d);
  C=new THREE.OrthographicCamera(-1,1,1,-1,-50,50);return true;}
// 비스듬한 옆모습으로 꽉 차게
function shot(obj,lie){S.add(obj);obj.rotation.set(.18,-.42,lie?-Math.PI/2:0);obj.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(obj),c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());
  const hw=Math.max(sz.x/2,sz.y/2*W0/H0)*1.12||1;C.left=-hw;C.right=hw;C.top=hw*H0/W0;C.bottom=-hw*H0/W0;C.position.set(c.x,c.y,c.z+10);C.lookAt(c);C.updateProjectionMatrix();
  R.setClearColor(0,0);R.render(S,C);const url=R.domElement.toDataURL();S.remove(obj);return url;}
// 도트 아이콘 (24×16 → 확대할 때 픽셀 그대로)
function dots(id){const cv=document.createElement('canvas');cv.width=24;cv.height=16;const x=cv.getContext('2d'),px=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h);};
  const e=ECOL[id];if(e){const cx=12,cy=8;for(let j=0;j<16;j++)for(let i=0;i<24;i++){const d=Math.hypot(i+.5-cx,j+.5-cy);if(d<5.2)px(i,j,1,1,d>4.1?'#2a1e32':d<2.2&&i<cx&&j<cy?'#ffffff':e);}return cv.toDataURL();}
  const L='#d8cfc4',A='#8fd8ff',K='#2a1e32';
  if(id==='proj'){px(3,7,13,2,L);for(let k=0;k<5;k++)px(15+k,3+k,2,2,A),px(15+k,11-k,2,2,A);}
  else if(id==='beam'){px(2,6,20,4,A);px(2,7,20,2,'#ffffff');px(1,5,2,6,K);}
  else if(id==='field'){for(let j=0;j<16;j++)for(let i=0;i<24;i++){const d=Math.hypot(i+.5-12,(j+.5-8)*1.3);if(d>5&&d<7)px(i,j,1,1,A);if(d<1.6)px(i,j,1,1,L);}}
  else if(id==='chain'){const p=[[3,4],[7,11],[11,4],[15,11],[19,4]];for(let k=0;k<p.length-1;k++){const [a,b]=p[k],[c2,d2]=p[k+1];for(let t=0;t<=8;t++)px(Math.round(a+(c2-a)*t/8),Math.round(b+(d2-b)*t/8),2,2,A);}}
  else if(id==='iron'){px(2,9,20,2,L);px(3,5,2,4,L);px(18,4,3,5,L);px(19,4,1,3,K);}// 가늠쇠: 모델은 점 두 개라 잘 안 보임
  else px(8,4,8,8,L);
  return cv.toDataURL();}
function url(p){const g=Math.max(1,Math.min(5,p.g|0)),key=p.id+'@'+g;if(cache.has(key))return cache.get(key);let u=null;
  try{const pi=D.PI[p.id];
    if(!pi)u=null;
    else if(p.id==='iron')u=null;
    else if(pi.line==='gun'&&window.GUN3D){const r=pi.slot==='body'?GUN3D.buildGun({body:p.id},g,0):GUN3D.buildPart(p.id,pi.slot,g);if(r&&init()){const m=new THREE.Mesh(r.geo,VXB.mtl);u=shot(m);if(pi.slot!=='body')r.geo.dispose();}}
    else if(pi.slot==='body'&&VX.WMOD[p.id]&&init()){const o=VX.weapon(p.id,g,p.mats);u=shot(o.root,true);VX.free(o);}
    else if(pi.slot==='sight'&&p.id.startsWith('sp_')&&init()){const o=VX.spirit(p.id,g);u=shot(o.root);VX.free(o);}
    if(!u)u=dots(p.id);}catch(e){console.log('R ERR 파츠 그림 '+key+' '+e.message);u=dots(p.id);}
  cache.set(key,u);return u;}
const img=p=>p?`<img class="kpic" src="${url(p)}" alt="">`:'';
return {url,img};})();
