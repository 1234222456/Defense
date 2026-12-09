/* 시험: #test → 자체 점검 로그("R ..."), #shotN → 장면 고정 스크린샷용 */
(function(){const HS=location.hash.slice(1);if(!HS.includes('test')&&!HS.includes('shot'))return;
const L=(...a)=>console.log('R '+a.join(' ')),ok=(c,m)=>L(c?'OK':'FAIL',m);
const step=(n,dt)=>{for(let i=0;i<n;i++){UI.update(dt||1/30);W.flush(50);if(W.navDirty)W.rebuildNav();if(W.supDirty){W.supDirty=false;const f=W.recomputeSupport();if(f.length)W.collapse(f);}}};
const {G,pl,EN,BUILD}=GM;
function startRun(){UI.openPan(null);localStorage.removeItem('bf_run');GM.newRun();UI.setStarted(true);}
function craft(id){Bench.open(G,UI.benchHooks);const e=Bench.entries().find(x=>x.id===id);if(!e){L('no entry',id);Bench.close();return null;}Bench.load(e);for(const m in G.inv)G.inv[m]=Math.max(G.inv[m],60);Bench.solve(false);
  const b=document.getElementById('bCraft');const dis=b.disabled;b.click();Bench.close();return !dis;}
function mkW(slot,ids,g){const L=ids.map(id=>{if(!id)return null;const p=GM.newPart(id,g||1,{mats:{}});G.parts.push(p);return p.uid;});G.loadout[slot]=L;GM.rebuildWeapons();GM.equip(slot);return G.weapons[slot];}
/* ---- 기지 도면 요새 점검 (a)~(i) ---- */
function reach(){const NX=W.NX,NZ=W.NZ,seen=new Uint8Array(NX*NZ),q=[0];seen[0]=1;// 바깥 모서리 칸 → 코어: 아래 두 칸 중 고체(함정 빼고)가 있으면 막힘
  const blk=(x,z)=>{for(let y=0;y<2;y++){const i=W.ci(x,y,z);if(W.CMAT[i]&&!(W.CFL[i]&W.FL.trap)&&W.CMATS[W.CMAT[i]]!=='core')return true;}return false;};
  while(q.length){const k=q.pop(),x=k%NX,z=(k/NX)|0;if(W.CMATS[W.CMAT[W.ci(x,0,z)]]==='core')return true;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz;if(a<0||b<0||a>=NX||b>=NZ)continue;const j=b*NX+a;if(seen[j]||blk(a,b))continue;seen[j]=1;q.push(j);}}return false;}
const tris=()=>W.S.children.reduce((a,o)=>a+(o.isMesh&&o.material===W.vmat&&o.geometry?o.geometry.attributes.position.count/3:0),0);
function digest(){let h=0,v=0;for(let i=0;i<W.NC;i++)if(W.CMAT[i])h=(h*31+i*7+W.CMAT[i]*13+W.CFL[i]+Math.round(W.CHP[i]))%1000000007;for(let i=0;i<W.VOX.length;i+=3)v=(v+W.VOX[i]*(i%97+1))%1000000007;return h+'/'+v+'/'+W.CVOX.size;}
function fortTests(){const G=GM.G,pl=GM.pl;
  // (a) 길 막힘 · (b) 총안 사격 · (g) 성능 · (h) 지은 직후 붕괴 0
  let badA=[],badB=[],badH=[];
  for(const lv of [1,2,3,4,5])for(const br of ["gun","magic"]){FORT.build(lv,br,null,{noBake:lv<5});const s=FORT.last,fall=W.recomputeSupport().length;if(fall)badH.push(lv+br+':'+fall);if(reach())badA.push(lv+br);
    let pb=0;const n=lv+3;for(let k=1;k<n;k++)for(let j=0;j<2;j++){const v=FORT.portView(k,j,-.7),h=W.rayGrid(v.eye,v.dir,3.2);if(!h)pb++;else badB.push(lv+br+' 변'+k+'-'+j+' '+h.t.toFixed(2)+'m');}
    L('fort',lv,br,'paint',s.paint+'ms','conv',s.conv+'ms','place',s.place+'ms','bake',s.bake+'ms','tris',Math.round(tris()/1000)+'k','vox',s.vox,'solid',s.solid,'deco',s.deco,'door',s.door,'ports',pb+'/'+2*(n-1),'mats',s.mats);}
  ok(!badA.length,'(a) 10 forts closed outside→core'+(badA.length?' leak '+badA.join(','):''));
  ok(!badB.length,'(b) embrasure shots pass at 1.55m'+(badB.length?' blocked '+badB.slice(0,6).join(' | '):''));
  ok(!badH.length,'(h) no collapse right after build'+(badH.length?' '+badH.join(','):''));
  ok(W.ALB.length<=63,'(g) palette '+W.ALB.length+'/63');
  // (c) 문
  FORT.build(2,'gun',null);const D2=GM.DOOR,dc=D2.cells.map(c=>W.ci(c.x,c.y,c.z)),mat0=dc.map(i=>W.CMAT[i]).join(),hp0=dc.map(i=>W.CMAX[i]).join();
  const sp=FORT.spawn();pl.p.set(sp[0],sp[1],sp[2]+.6);const c1=!reach();const op=GM.useDoor();const o1=D2.open&&reach();const fl=W.recomputeSupport().length;GM.useDoor();
  ok(dc.length>0&&c1&&op&&o1&&!fl&&!D2.open&&!reach()&&dc.map(i=>W.CMAT[i]).join()===mat0&&dc.map(i=>W.CMAX[i]).join()===hp0&&dc.every(i=>W.CVOX.has(i)&&(W.CFL[i]&W.FL.door)),'(c) door '+dc.length+' cells: closed '+c1+' → open path '+o1+' (collapse '+fl+') → closed, mats '+mat0.split(',').slice(0,3)+' kept');
  // (d) 벽 칸 파괴 → 틀 삭제 · 복셀 0
  {const [x,y,z]=FORT.wallCell(),i=W.ci(x,y,z),had=W.CVOX.has(i);const r=W.hurtCell(x,y,z,1e6);let nz=0;for(let sy=0;sy<6;sy++)for(let sz=0;sz<6;sz++)for(let sx=0;sx<6;sx++)if(W.VOX[W.I(x*6+sx,y*6+sy,z*6+sz)])nz++;
    ok(had&&r===2&&!W.CVOX.has(i)&&!W.CMAT[i]&&nz===0,'(d) wall cell '+[x,y,z]+' broken: tpl gone, vox '+nz);step(5);}
  // (e) 3단계 저장 → 복원 일치
  {FORT.build(3,'gun',null);G.phase='build';const [x,y,z]=FORT.wallCell();W.hurtCell(x,y,z,1e6);W.hurtCell(x,y+1,z,5);step(3);const d0=digest(),c0=W.CVOX.size;UI.save();const okR=UI.restore();const d1=digest();
    ok(okR&&d0===d1&&G.base.lv===3&&G.base.br==='gun','(e) lv3 save/restore '+d0+' → '+d1);}
  // (f) 4웨이브 정산 → 계열 카드 → 2단계
  {FORT.build(1,'gun',null);let w2=1;while(FORT.lvOfWave(w2+1)<2)w2++;G.wave=w2;G.phase='settle';G.timer=0;G.pause=0;UI.update(1/30);const cd=document.getElementById('cards'),shown=cd.style.display==='flex'&&document.getElementById('cTitle').textContent.startsWith('기지 증축')&&document.getElementById('cList').children.length===2;
    cd.style.display='none';G.pause=Math.max(0,G.pause-1);FORT.choose('magic');ok(shown&&G.wave===w2+1&&G.base.lv===2&&G.base.br==='magic'&&!reach(),'(f) wave '+w2+' settle → branch cards → '+G.base.br+' lv'+G.base.lv);}
  // (i) 방어시설이 적을 공격
  const hitTest=(lv,br,ids)=>{FORT.build(lv,br,null);G.phase='raid';GM.spawnQ=[];G.core.hp=G.core.max;const res=[];
    for(const id of ids){const d=FORT.defs.find(x=>x.id===id);if(!d){res.push(id+':없음');continue;}const L2=Math.hypot(d.p.x,d.p.z)||1,ex=d.a?d.p.x:d.p.x+d.p.x/L2*(d.r?Math.min(6,d.r*.5):3),ez=d.a?d.p.z:d.p.z+d.p.z/L2*(d.r?Math.min(6,d.r*.5):3);
      G.phase='raid';G.pause=0;const e=GM.spawnEnemy('adv',0,false);e.hp=e.max=5000;e.y=0;const s0=GM.SUMMONS.filter(s=>!s.dead).length;let slow=0;// 앞 적을 죽이면 endRaid 로 정산 단계가 됨 → 매번 습격 단계로
      for(let k=0;k<70;k++){e.p.set(ex,0,ez);e.kb&&e.kb.set(0,0,0);UI.update(1/30);slow=Math.max(slow,e.slowK||0,e.burnD||0);}
      const okk=e.hp<e.max||slow>0||GM.SUMMONS.filter(s=>!s.dead).length>s0;res.push(id+':'+(okk?'OK':'X')+'('+Math.round(e.max-e.hp)+')');GM.dmgEnemy(e,1e7,{});step(2);}
    return res;};
  const rg=hitTest(5,'gun',['battery','sentry','mg','wire','trap']),rm=hitTest(5,'magic',['firetower','circle','ward','fireground','frost','tree5']);
  ok(![...rg,...rm].some(x=>!x.includes(':OK')),'(i) defenses act — '+rg.concat(rm).join(' '));
  G.phase='build';for(const s of GM.SUMMONS)s.hp=0;step(3);}
function selfTest(){const t0=performance.now();try{
  startRun();ok(G.phase==='build'&&G.wave===1,'new run build phase');ok(G.weapons[0]&&G.weapons[0].body==='pistol'&&G.weapons[0].muz==='barrel'&&G.weapons[0].sig==='iron','starter pistol+barrel+ap+iron');
  if(window.FORT){fortTests();startRun();}
  ok(craft('wall'),'craft wall');ok(G.structs.length>=1,'struct stamp added');
  ok(craft('smg'),'craft smg (part item)');ok(G.weapons.some(w=>w&&w.body==='smg'),'smg body → weapon slot');
  // 조각 판: 철갑탄 3칸 세로 → 1칸 조각 3개 = 합체 Lv2 + 세로 줄 1 (환급)
  Bench.open(G,UI.benchHooks);Bench.load(Bench.entries().find(x=>x.id==='ap'&&x.stage==='blank'));const BS=Bench.S;G.inv.iron=50;const iron0=G.inv.iron;
  for(let r=0;r<3;r++){G.tray.unshift({id:900+r,cells:[[0,0]],size:1,mat:'iron',paid:'iron'});Bench.place({from:'tray',i:0},r,1);}
  const gs=Bench.groups(BS.pieces);ok(gs.length===1&&gs[0].lv===2,'merge Lv2 ('+gs.map(g=>g.lv)+')');ok(BS.lines===1&&G.inv.iron===iron0+1,'line refund ('+BS.lines+', iron '+iron0+'→'+G.inv.iron+')');
  const k=Bench.calc();ok(k.full&&k.stars===3&&k.mult>1.3,'stars '+k.stars+' mult '+k.mult.toFixed(3));L('combo',BS.combo,'score',BS.score);
  Bench.undo();ok(!Bench.calc().full&&G.inv.iron===iron0,'undo restores refund');Bench.close();
  // 뽑기: 확률 · 천장 · 10연
  Bench.open(G,UI.benchHooks);Bench.load(Bench.entries().find(x=>x.id==='pistol'&&x.stage==='blank'));G.tray.length=0;G.pq.length=0;G.inv.iron=100;G.pity=3;G.fever=0;Bench.pull(1);ok(G.tray[0]&&G.tray[0].size>=4,'pity → 4+ ('+(G.tray[0]&&G.tray[0].size)+')');
  G.tray.length=0;Bench.pull(10);{const n=G.tray.length+G.pq.length;ok(n>0&&n<=10&&[...G.tray,...G.pq].some(p=>p.size>=4),'10-pull guarantee ('+n+' pieces, 꽝 제외)');}ok(G.inv.iron===100-D.GTIER[0].c1-D.GTIER[0].c10,'pull costs ('+G.inv.iron+')');
  const h=Bench.S;Bench.hint(true);ok(h.hinted&&h.hint,'hint shown, ★3 blocked');G.tray.length=0;G.pq.length=0;Bench.close();
  // 건설: 도장 (재료만)
  BUILD.on=true;BUILD.tool='place';BUILD.sel=GM.buildItems().length-1;pl.p.set(0,0,8);pl.yaw=Math.PI;pl.pitch=-.7;GM.updGhost();L('ghost ok',BUILD.ok,BUILD.why||'');const n0=G.structs.length,w0=G.inv.wood;GM.doPlace();L('stamp kept',G.structs.length===n0,'wood',w0,'→',G.inv.wood);BUILD.on=false;
  GM.beginRaid();ok(G.phase==='raid','raid started');step(300,1/30);L('enemies alive',EN.filter(e=>!e.dead).length,'queue',GM.spawnQ.length,'kills',G.stats.kills);
  // 총구·헤드 × 총탄·코어: 하나씩 쏴 보기
  const combos=[['pistol','barrel','ap'],['smg','shotgun','incend'],['rifle','sniper','shock'],['rifle','grenade','explo'],['wand','proj','fire'],['staff','beam','ice'],['staff','field','ice'],['staff','chain','bolt'],['scepter','proj','summonc'],['lmg','barrel','shock'],['staff','shotgun','fire'],['pistol','barrel','ap','laser'],['rifle','sniper','shock','scope'],['smg','shotgun','incend','iron']];
  for(const c of combos){const w=mkW(3,c,2);w.ammo=w.base.mag;w.heat=0;w.over=0;/* 같은 슬롯 이전 무기의 탄 수가 넘어오므로 채우고 시작 */const e=GM.spawnEnemy('knight',0,false);e.p.set(0,0,-12);e.y=0;e.yaw=Math.PI;pl.p.set(0,0,-6);pl.yaw=0;pl.pitch=-.05;pl.mana=999;pl.reload=0;const h0=e.hp;
    for(let i=0;i<8;i++){e.p.set(0,0,-12);pl.cd=0;pl.mana=999;GM.fire();step(3,1/30);}for(let i=0;i<40;i++){e.p.set(0,0,-12);step(1,1/30);}ok(e.hp<h0||e.dead,c.join('+')+' '+w.style+' dmg '+Math.round(h0-Math.max(0,e.hp))+(w.set?' set '+w.set.id:''));if(!e.dead)GM.dmgEnemy(e,1e6,{});}
  ok(mkW(3,['lmg','barrel','shock'],4).set&&G.weapons[3].setPow===.8,'storm set legendary pow .8');ok(mkW(3,['lmg','barrel','shock'],1).setPow===.3,'storm set common pow .3');

  // ---- 화기 4파츠 · 마법 정령 ---- (레이드 중 시간을 더 쓰므로 코어 체력 채움)
  G.core.hp=G.core.max;
  {const cells=r=>r.join('').replace(/\./g,'').length;let bad=[];for(const p of D.PARTS)for(let gi=0;gi<4;gi++){const rows=p.g[gi],sz=D.SIZE[p.slot][gi+1];
      if(rows.length!==sz[0]||rows.some(r=>r.length!==sz[1])||!D.connected(rows)||(gi&&cells(rows)<cells(p.g[gi-1]))||(gi===3&&p.m5.some(([r,c])=>!rows[r]||rows[r][c]==='.'||rows[r][c]==null)))bad.push(p.id+gi);}
    ok(!bad.length,'4parts blueprints '+D.PARTS.length+' parts × 4 grades'+(bad.length?' bad '+bad.join(','):''));
    ok(D.PARTS.filter(p=>p.line==='gun'&&p.slot==='sight').length===4&&D.PARTS.filter(p=>p.line==='magic'&&p.slot==='sight').length===4,'4th slot: 4 sights + 4 spirits');}
  {const w=mkW(3,['rifle','barrel','ap','dot'],3),m=D.GRADE[3].mul;
    ok(w.cap===120*m&&Math.abs(w.rng-40*m)<1e-6&&w.dmg===20*m&&w.base.mag>0&&w.base.rps>0,'gun stats from 4 parts (cap '+w.cap+' rng '+w.rng.toFixed(0)+' dmg '+w.dmg+' mag '+w.base.mag+')');
    ok(w.pairs.includes('precise')&&w.vm.sight==='dot','pair precise + sight model');
    const VM=GM.VM,pc=VM&&VM.g4&&VM.meshes[0].geometry.attributes.position.count;ok(pc>1000&&w.tip&&w.tip.x>.4,'held gun = design 3D ('+pc+' verts, tip '+(w.tip&&w.tip.x.toFixed(2))+')');
    {const fk=(w.px&&w.px.fallK)||1;ok(Math.abs(GM.rangeK(w,w.rng*2)-(1-D.HEAT.fall*fk))<1e-6&&GM.rangeK(w,w.rng*.5)===1,'range falloff −'+Math.round(D.HEAT.fall*fk*100)+'% at 2× range');}
    w.heat=0;w.over=0;pl.reload=0;let n=0;while(w.over<=0&&n<200){w.ammo=w.base.mag;pl.cd=0;GM.fire();n++;}
    ok(w.over>0&&w.heat===w.cap,'overheat after '+n+' shots (heat/shot '+w.heatPer+')');const am=w.ammo;pl.cd=0;GM.fire();ok(w.ammo===am,'no fire while overheated');
    step(60,1/30);ok(w.over===0&&w.heat<w.cap,'cools after overheat ('+Math.round(w.heat)+')');
    w.heat=w.cap*.95;w.ammo=0;pl.reload=0;GM.reload();ok(w.heat===0&&w.perfN===5,'perfect cooling');pl.reload=0;
    w.heat=w.cap*.5;w.ammo=0;GM.reload();ok(Math.abs(w.heat-w.cap*.1)<1e-6,'reload heat −40%');pl.reload=0;
    ok(mkW(3,['lmg','barrel','shock','scope'],4).set&&G.weapons[3].set.id==='storm','set judged by first 3 parts (sight free)');}
  {let n3=0,bad3=[],t3=performance.now();const by=s=>D.PARTS.filter(p=>p.line==='gun'&&p.slot===s).map(p=>p.id),M=by('muzzle'),A=by('ammo'),Sg=by('sight');
    by('body').forEach((b,i)=>{for(let g=1;g<=5;g++){const k=(i+g)%4,R=GUN3D.buildGun({body:b,muzzle:M[k],ammo:A[(k+1)%4],sight:Sg[(k+2)%4]},g,0),pa=R.geo.attributes.position.array;
      if(!pa.length||!pa.every(Number.isFinite)||R.size.x<.1)bad3.push(b+g);else n3++;}});
    ok(!bad3.length,'gun3d models '+n3+'/20 ('+Math.round(performance.now()-t3)+'ms)'+(bad3.length?' bad '+bad3.join(','):''));}
  {const w=mkW(3,['staff','field','ice','sp_ice'],3);ok(w.spirit&&w.spirit.id==='sp_ice'&&w.set&&w.set.id==='frost','magic 4th = spirit, set still by 3 parts');
    pl.down=0;pl.hp=pl.max;step(2,1/30);ok(GM.SPR.o&&GM.SPR.o.root.parent&&GM.SPR.o.root.visible,'spirit shown while held'+(GM.SPR.o&&GM.SPR.o.root.visible?'':' (down '+pl.down+' build '+GM.BUILD.on+' key '+GM.SPR.key+' o '+!!GM.SPR.o+' hp '+pl.hp+' phase '+G.phase+')'));
    for(const s of GM.SUMMONS)s.hp=0;step(1);/* 앞 시험의 소환 코어가 확률로 남긴 나무가 적을 잡으면 웨이브가 끝나 정령 시험이 흔들림 */G.core.hp=G.core.max;G.phase='raid';for(const sp of ['sp_fire','sp_ice','sp_bolt','sp_summon']){mkW(3,['staff','proj','fire',sp],3);const e=GM.spawnEnemy('adv',0,false);for(const x of GM.EN)if(!x.dead&&x!==e)GM.dmgEnemy(x,1e7,{});e.st='walk';e.p.set(0,0,-9.5);e.y=0;pl.p.set(0,0,-6);pl.yaw=0;pl.pitch=-.05;pl.down=0;
      const h0=e.hp,s0=GM.SUMMONS.filter(s=>!s.dead).length,n0=GM.SPR.n;GM.SPR.cd=0;for(let i=0;i<40;i++){e.p.set(0,0,-9.5);step(1,1/30);}
      const okk=sp==='sp_summon'?GM.SUMMONS.filter(s=>!s.dead).length>s0||GM.SUMMONS.filter(s=>s.kind==='treant'&&!s.dead).length>=2:GM.SPR.n>n0&&(e.hp<h0||e.dead);
      ok(okk,'spirit '+sp+' effect (fires '+(GM.SPR.n-n0)+', dmg '+Math.round(h0-Math.max(0,e.hp))+')');if(!e.dead)GM.dmgEnemy(e,1e6,{});}
    G.loadout[3]=null;GM.rebuildWeapons();GM.equip(0);step(2,1/30);ok(!GM.SPR.o,'spirit gone when weapon without spirit held');}
  G.core.hp=G.core.max;
  // 궁극기 6종 (세트 무관 강제)
  for(const u of D.ULTS){G.ultG=1;for(let k=0;k<6;k++){const x=GM.spawnEnemy('adv',0,false);x.p.set(rnd(-4,4),0,rnd(-12,-8));}const tu=performance.now();G.phase='raid';UI.useUlt(u.id);const st0=!!UI.ULT;let sn=0;while(UI.ULT&&sn<240){step(1,1/30);sn++;}ok(st0&&!UI.ULT,'ult '+u.id+' finished '+(sn/30).toFixed(1)+'s '+Math.round(performance.now()-tu)+'ms');}// 궁극기 단계가 길어짐(최대 5.7초) → 끝날 때까지 최대 8초
  const p=UI.pick3();ok(p.length===3,'pick3 → '+p.map(x=>x.c.n).join(','));p.forEach(x=>UI.applyCard(x));
  let broke=0;const wc=FORT.wallCell();for(let y=0;y<4;y++){const r=W.hurtCell(wc[0],y,wc[2],9999,'phys');if(r===2)broke++;}step(30);L('broke cells',broke);
  G.phase='build';const np=G.parts.length;UI.save();const had=!!localStorage.getItem('bf_run');ok(had,'saved');ok(UI.restore(),'restored');ok(G.phase==='build','phase after restore');ok(G.parts.length===np&&G.weapons.filter(Boolean).length>=2,'parts+loadout restored ('+G.parts.length+')');
  {const s=JSON.parse(localStorage.getItem('bf_run'));s.v=2;s.g.loadout=s.g.loadout.map(l=>l?l.slice(0,3):null).slice(0,4);localStorage.setItem('bf_run',JSON.stringify(s));const nw=G.weapons.filter(Boolean).length;
    ok(UI.restore()&&G.loadout.length===4&&G.loadout.every(l=>!l||l.length===4)&&G.weapons.filter(Boolean).length===nw,'old v2 save (3 slots) → 4 slots');UI.save();ok(JSON.parse(localStorage.getItem('bf_run')).v===3,'save version 3');}

  for(let w=0;w<3;w++){GM.beginRaid();for(let k=0;k<200&&G.phase==='raid';k++){step(10,1/20);for(const e of EN)if(!e.dead)GM.dmgEnemy(e,1e6,{type:'phys'});}step(200,1/20);L('wave now',G.wave,G.phase,'lv',G.lv,'core',Math.round(G.core.hp));}
}catch(err){L('FAIL exception',err.message,(err.stack||'').split('\n').slice(0,4).join(' | '));}
  L('done',Math.round(performance.now()-t0)+'ms');}
function rnd(a,b){return a+Math.random()*(b-a);}
function shot(){const n=(HS.match(/shot(\d)/)||[0,'1'])[1];document.body.classList.add('noanim');if(n!=='4')UI.queueLevel=()=>{};startRun();G.pause=0;
  if(n==='1'){const v=FORT.portView(1,1);pl.p.copy(v.p);pl.yaw=v.yaw+.12;pl.pitch=-.04;step(5);}                // 총안 안쪽 1인칭 (1번 변 두 번째 총안)
  if(n==='2'){const spn=(HS.match(/sp=(\w+)/)||[])[1];mkW(1,spn?['staff','proj','fire','sp_'+spn]:['rifle','sniper','shock','scope'],spn?4:3);if(HS.includes('tp'))pl.tp=true;GM.beginRaid();step(260,1/30);pl.p.set(0,4,6);pl.yaw=Math.PI;pl.pitch=-.2;step(2);}  // 레이드 중
  if(n==='3'){Bench.open(G,UI.benchHooks);Bench.load(Bench.entries().find(x=>x.id==='smg'));G.inv.iron=40;G.inv.steel=20;G.inv.copper=20;const S=Bench.S;
    const put=(cells,mat,r,c)=>{G.tray.unshift({id:800+r*9+c,cells,size:cells.length,mat,paid:mat});return Bench.place({from:'tray',i:0},r,c);};
    for(const [r,c] of Object.keys(S.cells).map(k=>k.split(',').map(Number)).filter(([r,c])=>r===2&&c<4))put([[0,0]],'steel',r,c);put([[0,0],[0,1]],'copper',3,0);
    G.tray.length=0;G.pq.length=0;G.pity=0;Bench.pull(1);Bench.pull(1);Bench.pull(1);document.getElementById('kCap').classList.remove('on');}           // 작업대 (조각 몇 개 놓음)
  if(n==='0'){mkW(1,['staff','field','ice','sp_ice'],3);mkW(2,['lmg','barrel','shock','dot'],4);for(const id of ['shotgun','fire','bolt','scepter'])G.parts.push(GM.newPart(id,2,{stars:2,mult:1.24}));Bench.open(G,UI.benchHooks);Bench.setTab('asm');Bench.S.psel=G.parts[G.parts.length-1].uid;Bench.setTab('asm');} // 조립 탭
  if(n==='4'){UI.showCards(UI.pick3(),'레벨 업! Lv 2',UI.applyCard,true);}                                       // 카드
  if(n==='5'){UI.menu();}                                                                                         // 메뉴
  if(n==='6'){BUILD.on=true;GM.buildItems();BUILD.sel=0;{const s=FORT.spawn();pl.p.set(s[0],s[1],s[2]);}pl.yaw=Math.PI;pl.pitch=-.4;UI.refreshBuild();step(3);} // 건설 모드
  if(n==='7'){G.lv=6;mkW(1,['rifle','grenade','explo'],3);mkW(2,['staff','chain','bolt'],3);G.wave=D.BOSS_W;G.phase='build';G.plan=GM.planWave(D.BOSS_W);GM.beginRaid();step(330,1/30);pl.p.set(0,4,6);pl.yaw=Math.PI;pl.pitch=-.2;step(2);}  // 보스 웨이브
  if(n==='8'){mkW(1,['lmg','barrel','shock','scope'],5);pl.p.set(0,0,6);step(3);}  // 신화 몸통 + 세트
  L('shot ready',n);}
addEventListener('load',()=>setTimeout(()=>{if(HS.includes('forttest')){const t0=performance.now();try{startRun();fortTests();}catch(err){L('FAIL exception',err.message,(err.stack||'').split('\n').slice(0,4).join(' | '));}L('done',Math.round(performance.now()-t0)+'ms');}else if(HS.includes('test'))selfTest();else shot();},300));})();
(function(){if(!location.hash.includes('perf'))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));
  for(const [id,t] of [['pistol',1],['ar',3],['lmg',4],['rotary',5],['worldtree',5],['ragnarok',5]]){let t0=performance.now();const m=VX.weapon(id,t,{});const t1=performance.now();let tri=0;m.root.traverse(o=>{if(o.geometry)tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;});L(id,'build',Math.round(t1-t0)+'ms','tris',Math.round(tri));VX.free(m);}
  let t0=performance.now();const m2=VX.weapon('rotary',5,{});L('rotary cached',Math.round(performance.now()-t0)+'ms');},300));})();
(function(){const HS=location.hash;if(!HS.includes('sim')&&!HS.includes('shot9'))return;addEventListener('load',()=>setTimeout(()=>{const L=(...a)=>console.log('R '+a.join(' '));const {G,pl,EN}=GM;
  document.body.classList.add('noanim');UI.queueLevel=()=>{};UI.openPan(null);GM.newRun();UI.setStarted(true);G.wave=HS.includes('shot9')?4:5;G.plan=GM.planWave(G.wave);pl.p.set(0,0,-3);
  const st=(n,dt)=>{for(let i=0;i<n;i++){UI.update(dt);W.flush(50);if(W.navDirty)W.rebuildNav();if(W.supDirty){W.supDirty=false;const f=W.recomputeSupport();if(f.length)W.collapse(f);}}};
  const cells0=W.CMAT.reduce((a,v)=>a+(v?1:0),0);GM.beginRaid();
  if(HS.includes('shot9')){st(900,1/30);pl.p.set(0,2.5,3.2);pl.yaw=Math.PI;pl.pitch=-.35;pl.vy=0;st(1,1/30);L('shot9 alive',EN.filter(e=>!e.dead).length);return;}
  for(let s=0;s<6;s++){st(450,1/30);const cells=W.CMAT.reduce((a,v)=>a+(v?1:0),0);const st2={};for(const e of EN)if(!e.dead)st2[e.st]=(st2[e.st]||0)+1;
    L('t',(s+1)*15+'s','core',Math.round(G.core.hp),'cells',cells0+'→'+cells,'alive',EN.filter(e=>!e.dead).length,'q',GM.spawnQ.length,'states',JSON.stringify(st2),'phase',G.phase,'plhp',Math.round(pl.hp));}},300));})();

(function(){const m=location.hash.match(/(?:#|,)v=([-0-9._]+)/);if(!m)return;addEventListener('load',()=>setTimeout(()=>{const [x,y,z,yaw,pitch]=m[1].split('_').map(Number);const {G,pl}=GM;document.body.classList.add('noanim');UI.queueLevel=()=>{};
  UI.openPan(null);GM.newRun();UI.setStarted(true);if(location.hash.includes('raid')){GM.beginRaid();for(let i=0;i<500;i++)UI.update(1/30);}pl.p.set(x,y,z);pl.yaw=yaw;pl.pitch=pitch;pl.vy=0;G.pause=1;if(location.hash.includes('nohud'))document.getElementById('hud').style.display='none';console.log('R view ready');},300));})();
