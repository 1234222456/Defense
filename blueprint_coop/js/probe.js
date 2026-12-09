// #walk 프로브: 실제 플레이처럼 새 게임 → 키 이벤트로 WASD·점프 → 게임 업데이트를 직접 돌려 위치 기록 (#walk-stuck: 옛 저장처럼 통로 밑에서 시작)
(()=>{if(!/walk(?!2)/.test(location.hash))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();if(location.hash.includes('stuck'))pl.p.set(0,0,4);
  const P=()=>pl.p.x.toFixed(2)+','+pl.p.y.toFixed(2)+','+pl.p.z.toFixed(2);L('start',P(),'hit',GM.hitP(pl.p),'phase',G.phase);
  const kd=(c,t)=>dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true}));
  const run=(c,sec)=>{kd(c,'keydown');for(let i=0;i<sec*30;i++)UI.update(1/30);kd(c,'keyup');for(let i=0;i<10;i++)UI.update(1/30);L(c,P(),'gr',pl.gr,'hit',GM.hitP(pl.p));};
  if(location.hash.includes('climb')){// 새 요새엔 계단·통로가 없음: 스폰에서 1번 변 두 번째 총안 자리까지 걸어가 보기
    const v=FORT.portView(1,1),s=FORT.spawn();pl.p.set(s[0],s[1],s[2]);for(let t=0;t<6;t++){const dx=v.p.x-pl.p.x,dz=v.p.z-pl.p.z,d=Math.hypot(dx,dz);if(d<.5)break;pl.yaw=Math.atan2(-dx,-dz);run('KeyW',Math.min(.5,d/5));L('to port',P(),'left',Math.hypot(v.p.x-pl.p.x,v.p.z-pl.p.z).toFixed(2));}return;}
  run('KeyW',1.5);run('KeyA',1);run('KeyS',1);run('KeyD',1);
  kd('Space','keydown');UI.update(1/30);kd('Space','keyup');let top=0;for(let i=0;i<40;i++){UI.update(1/30);top=Math.max(top,pl.p.y);}L('jump top',top.toFixed(2),'land',P());
  for(const [tx,tz] of [[0,1],[0,12]])for(let t=0;t<4;t++){const dx=tx-pl.p.x,dz=tz-pl.p.z,d=Math.hypot(dx,dz);if(d<.4)break;pl.yaw=Math.atan2(-dx,-dz);run('KeyW',Math.min(1.5,d/5));}L('to gate',P(),'out',pl.p.z>(GM.DOOR.cells[0].z+1-W.NZ/2)*W.CS);// 문(+z 가운데)으로 꺾어 나가기
  }catch(e){L('ERR',e.message,e.stack&&e.stack.split('\n')[1]);}},1500));})();
// #feel=몸통,총구,총탄,상태(idle|fire|reload|sprint|walk|air) : 손맛 화면 확인용 한 장면
(()=>{const m=location.hash.match(/feel=([a-z]+),([a-z]+),([a-z]+),([a-z]+)/);if(!m)return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();const st=(n,dt)=>{for(let i=0;i<n;i++){UI.update(dt||1/30);UI.render(dt||1/30);}};
  const L2=[m[1],m[2],m[3]].map(id=>{const p=GM.newPart(id,+(location.hash.match(/g=([1-5])/)||[0,3])[1],{mats:{}});G.parts.push(p);return p.uid;});G.loadout[1]=L2;GM.rebuildWeapons();GM.equip(1);
  pl.p.set(1.5,0,-1.5);pl.yaw=.6;pl.pitch=-.05;st(20);const s=m[4],K=GM.keys;
  if(s==='fire'){pl.cd=0;GM.fire();st(2);GM.flT=99;}
  if(s==='reload'){G.weapons[1].ammo=0;GM.reload();st(16);}
  if(s==='sprint'){K.ShiftLeft=K.KeyW=true;st(30);}
  if(s==='walk'){K.KeyW=true;st(13);}
  if(s==='air'){pl.vy=5.2;pl.gr=false;st(6);}
  L('feel',s,'hands',Feel.hands.length,'vm',GM.vmG.position.toArray().map(v=>v.toFixed(3)).join(','),'rot',GM.vmG.rotation.toArray().slice(0,3).map(v=>(+v).toFixed(3)).join(','));
  Feel.apply=()=>{};G.pause=1;}catch(e){L('ERR',e.message,(e.stack||'').split('\n')[1]);}},1500));})();
// #prof : 무기 모델 옆모습(구간별 최저/최고 y) — 손 위치 표 만들 때
(()=>{if(!location.hash.includes('prof'))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  for(const id of Object.keys(VX.WMOD)){const o=VX.weapon(id,3,{}),cl=o.pr.cells,mag=['wand','staff','estaff','scepter','worldtree'].includes(id),ax=mag?1:0;let lo=1e9,hi=-1e9;
    for(let i=0;i<cl.length;i+=6){lo=Math.min(lo,cl[i+ax]);hi=Math.max(hi,cl[i+ax]);}const n=20,mn=Array(n).fill(9),mx=Array(n).fill(-9);
    for(let i=0;i<cl.length;i+=6){const b=Math.min(n-1,Math.floor((cl[i+ax]-lo)/(hi-lo)*n)),v=mag?cl[i]:cl[i+1];mn[b]=Math.min(mn[b],v);mx[b]=Math.max(mx[b],v);}
    L(id,'lo',lo.toFixed(3),'hi',hi.toFixed(3),'min',mn.map(v=>v.toFixed(2)).join(' '),'| max',mx.map(v=>v.toFixed(2)).join(' '));VX.free(o);}},1500));})();
// #ghost : 쏜 뒤 화면에 남는 것(섬광·연기·탄피·뷰모델 장면 물체) 시간별 기록
(()=>{if(!location.hash.includes('ghost'))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();const st=n=>{for(let i=0;i<n;i++){UI.update(1/30);UI.render(1/30);}};st(15);
  const vis=()=>W.VS_.children.filter(o=>o.visible&&o!==GM.vmG).map(o=>(o.type||'?')+(o.material&&o.material.opacity!=null?'@'+(+o.material.opacity).toFixed(2):'')).join(' ');
  L('before',vis(),'worldFx',GM.FX_N());for(let k=0;k<5;k++){pl.cd=0;GM.fire();st(1);}for(const [n,t] of [[1,'.03'],[3,'.13'],[6,'.33'],[9,'.63'],[12,'1.03']]){st(n);L('t',t,'flT',(+GM.flT).toFixed(3),'worldFx',GM.FX_N(),'|',vis());}}catch(e){L('ERR',e.message);}},1500));})();
// #ctl : 성문 E 열기 → 밖으로 → 닫기 · 앉기 C · 3인칭 V 자동 사격 (#ctl-tp: 마지막 장면을 3인칭으로)
(()=>{if(!location.hash.includes('ctl'))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();const P=()=>pl.p.x.toFixed(2)+','+pl.p.y.toFixed(2)+','+pl.p.z.toFixed(2);
  const kd=(c,t)=>dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true})),st=n=>{for(let i=0;i<n;i++)UI.update(1/30);};
  const run=(c,sec)=>{kd(c,'keydown');st(sec*30);kd(c,'keyup');st(10);};const lin=()=>GM.DOOR.cells.map(c=>W.CMAT[W.ci(c.x,c.y,c.z)]).join('');
  L('pre-collapse',JSON.stringify(W.recomputeSupport()));pl.yaw=Math.PI;run('KeyW',2);L('at gate',P(),'near',GM.doorNear(),'open',GM.DOOR.open);
  kd('KeyE','keydown');kd('KeyE','keyup');st(2);const fall=W.recomputeSupport();L('E',GM.DOOR.open,'collapse',JSON.stringify(fall).slice(0,200),'lintel',lin());
  run('KeyW',2);L('outside',P());pl.yaw=0;run('KeyW',.6);pl.p.set(0,0,W.cellCenter(0,0,GM.DOOR.cells[0].z).z+1.2);st(2);L('back',P(),'near',GM.doorNear());kd('KeyE','keydown');kd('KeyE','keyup');st(2);L('closed',!GM.DOOR.open,'hit',GM.hitP(pl.p),P());
  {const s=FORT.spawn();pl.p.set(s[0],s[1],s[2]);}kd('KeyC','keydown');st(15);L('crouch eye',pl.eye.toFixed(2),'hgt',pl.hgt.toFixed(2));kd('KeyC','keyup');st(15);L('stand eye',pl.eye.toFixed(2));
  {const s=FORT.spawn();pl.p.set(s[0],s[1],s[2]);}pl.yaw=Math.PI;st(5);kd('KeyV','keydown');kd('KeyV','keyup');const e=GM.spawnEnemy('knight',0,false);e.p.set(2.5,0,-2);e.y=0;pl.yaw=0;const h0=e.hp;st(20);
  L('tp',pl.tp,'autoT',!!GM.autoT,'enemy hp',h0.toFixed(0),'->',e.hp.toFixed(0),'ammo',(G.weapons[G.cur]||{}).ammo);
  if(location.hash.includes('tp')){e.hp=1e6;G.pause=1;for(let i=0;i<3;i++)UI.render(1/30);}
  }catch(er){L('ERR',er.message,(er.stack||'').split('\n')[1]);}},1500));})();
// #vm=상태 : 새 게임 기본 무기 그대로 1인칭 한 장면 (idle|walk|fire|ads|reload)
(()=>{const m=location.hash.match(/vm=([a-z]+)/);if(!m)return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();const st=n=>{for(let i=0;i<n;i++){UI.update(1/30);UI.render(1/30);}};pl.p.set(1.5,0,-1.5);pl.yaw=.6;pl.pitch=-.05;st(20);const s=m[1],K=GM.keys;
  if(s==='walk'){K.KeyW=true;st(13);}if(s==='fire'){pl.cd=0;GM.fire();st(2);}if(s==='ads'){GM.mR=true;st(15);}if(s==='reload'){G.weapons[G.cur].ammo=0;GM.reload();st(14);}
  const w=G.weapons[G.cur];L('vm',s,'w',w&&w.id,'t',w&&w.t,'pos',GM.vmG.position.toArray().map(v=>v.toFixed(3)).join(','),'rot',GM.vmG.rotation.toArray().slice(0,3).map(v=>(+v).toFixed(2)).join(','));Feel.apply=()=>{};G.pause=1;}catch(e){L('ERR',e.message);}},1500));})();
// #tp=상태 : 3인칭 한 장면 (idle|walk|shoot|side)
(()=>{const m=location.hash.match(/tp=([a-z]+)/),K0=GM.keys;if(!m)return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();const st=n=>{for(let i=0;i<n;i++){UI.update(1/30);UI.render(1/30);}};UI.camFix=null;pl.p.set(-1,0,2);pl.yaw=0;pl.pitch=-.08;pl.tp=true;st(10);if(m[1]==='crouch'){K0.KeyC=true;st(10);}const s=m[1],K=GM.keys;
  if(s==='side'){pl.yaw=Math.PI/2;st(3);}if(s==='walk'){K.KeyW=true;st(9);}
  if(s==='shoot'){const e=GM.spawnEnemy('knight',0,false);e.p.set(-3,0,-2.5);e.y=0;e.hp=1e6;st(5);}
  L('tp',s,'pos',pl.p.toArray().map(v=>v.toFixed(2)).join(','),'cam',W.cam.position.toArray().map(v=>v.toFixed(2)).join(','),'autoT',!!GM.autoT);G.pause=1;for(let i=0;i<2;i++)UI.render(1/30);}catch(e){L('ERR',e.message,(e.stack||'').split('\n')[1]);}},1500));})();
// #chars=이름 : 캐릭터 1~5등급 나란히 (등급 성장 확인)
(()=>{const m=location.hash.match(/chars=([a-zA-Z]+)/);if(!m)return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  try{const {G,pl}=GM;document.getElementById('mNew').click();const HI=location.hash.includes('hi');for(let t=HI?3:1;t<=5;t++){const o=VX.char(m[1],t);o.root.position.set(HI?(t-4)*1.05:(t-3)*1.2,0,HI?2.4:1.7);o.root.rotation.y=HI?.3:.5;W.S.add(o.root);const lb=o.limbs||{};if(location.hash.includes('walk2')){lb.legL&&(lb.legL.rotation.x=.55);lb.legR&&(lb.legR.rotation.x=-.55);lb.armL&&(lb.armL.rotation.x=-.45);lb.armR&&(lb.armR.rotation.x=.45);lb.shinR&&(lb.shinR.rotation.x=.9);lb.shinL&&(lb.shinL.rotation.x=.1);lb.foreL&&(lb.foreL.rotation.x=-.7);lb.foreR&&(lb.foreR.rotation.x=-.3);}
    o.root.rotation.order='YXZ';if(location.hash.includes('wind')){lb.armR&&(lb.armR.rotation.x=-2.4);o.root.rotation.x=-.15;}if(location.hash.includes('strike')){lb.armR&&(lb.armR.rotation.x=.7);o.root.rotation.x=.3;}L('t',t,'limbs',Object.keys(lb).join('/'));}
  pl.p.set(0,0,4.1);pl.yaw=0;pl.pitch=-.12;GM.vmG.scale.setScalar(.0001);document.getElementById('hud')&&(document.getElementById('hud').style.display='none');G.pause=1;for(let i=0;i<3;i++)UI.render(1/30);L('chars',m[1]);}catch(e){L('ERR',e.message);}},1500));})();
// #tui : 터치 화면 확인용 — 새 게임 시작 후 멈춤
(()=>{if(!location.hash.includes('tui'))return;addEventListener('load',()=>setTimeout(()=>{document.getElementById('mNew').click();for(let i=0;i<20;i++){UI.update(1/30);UI.render(1/30);}GM.G.pause=1;console.log('R tui sw '+document.documentElement.scrollWidth+' iw '+innerWidth);for(const el of document.querySelectorAll('body *')){const r=el.getBoundingClientRect();if(r.right>innerWidth+2&&r.width>0&&getComputedStyle(el).position!=='static')console.log('R wide '+(el.id||el.className)+' '+Math.round(r.left)+'-'+Math.round(r.right));}},1500));})();
// #lineup=웨이브 : 실제 게임 화면에서 변이체 6종 줄 세우기 (웨이브로 등급)
(()=>{const m=location.hash.match(/lineup=([0-9]+)/);if(!m)return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));try{const {G,pl}=GM;document.getElementById('mNew').click();G.wave=+m[1];const T=['adv','knight','priest','archer','mage','dwarf'];T.forEach((k,i)=>{const e=GM.spawnEnemy(k,0,false);e.p.set(-3.1+i*1.25,0,-1.2);e.y=0;e.yaw=0;e.hp=1e6;});pl.p.set(0,0,3.3);pl.yaw=0;pl.pitch=-.1;for(let i=0;i<8;i++){UI.update(1/30);UI.render(1/30);}GM.vmG.visible=false;G.pause=1;L('lineup tier',GM.tierOfWave(G.wave));}catch(e){L('ERR',e.message);}},1500));})();
// #bosses : 변이 보스 5종 (실제 등급: 성기사단장 4 · 나머지 5)
(()=>{if(!location.hash.includes('bosses'))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));try{const {G,pl}=GM;document.getElementById('mNew').click();['riftPaladin','riftWarrior','riftArchmage','riftSaint','riftRogue'].forEach((n,i)=>{const o=VX.char(n,i?5:4);o.root.position.set((i-2)*1.45,0,1.25);o.root.rotation.y=.25;W.S.add(o.root);});pl.p.set(0,0,4.3);pl.yaw=0;pl.pitch=-.02;GM.vmG.scale.setScalar(.0001);document.getElementById('hud').style.display='none';G.pause=1;for(let i=0;i<3;i++)UI.render(1/30);L('bosses');}catch(e){L('ERR',e.message);}},1500));})();
// #hit : 타격 반응 확인 — 맞히기(젖힘·찌그러짐) → 처치(넘어짐 → 조각) · #hit-fall 은 넘어지는 중간에 멈춤
(()=>{if(!/#hit/.test(location.hash))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));try{const {G,pl}=GM;document.getElementById('mNew').click();const st=n=>{for(let i=0;i<n;i++){UI.update(1/30);UI.render(1/30);}};
  G.wave=15;const e=GM.spawnEnemy('knight',0,false);e.p.set(-2.4,0,-.8);e.y=0;e.yaw=0;e.spawnT=0;e.hp=e.max=5000;pl.p.set(-2.4,0,2.2);pl.yaw=0;pl.pitch=-.17;st(3);
  pl.cd=0;GM.fire();UI.update(1/30);const r=e.mdl.root;L('hit hk',(e.hk||0).toFixed(2),'rotX',r.rotation.x.toFixed(3),'scaleY',r.scale.y.toFixed(3),'hm',document.getElementById('hm').getAttribute('class'));st(6);L('recover hk',(e.hk||0).toFixed(2));
  e.hp=1;pl.cd=0;pl.bloom=0;GM.dmgEnemy?GM.dmgEnemy(e,50,{dir:new THREE.Vector3(0,0,-1)}):GM.fire();st(1);L('kill dead',e.dead,'hm',document.getElementById('hm').getAttribute('class'),'inScene',!!e.mdl.root.parent);
  if(location.hash.includes('fall')){st(3);G.pause=1;GM.vmG.visible=false;UI.render(1/30);L('fall pose');return;}st(12);L('after inScene',!!e.mdl.root.parent);}catch(er){L('ERR',er.message,(er.stack||'').split(String.fromCharCode(10))[1]);}},1500));})();
