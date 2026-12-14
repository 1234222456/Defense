/* 도면 요새 — 기획서 수치 (2026-12-07 기획서 그대로, '가정' 표시는 기획서에 없는 내 추정) */
window.D=(function(){'use strict';
/* ---------- 재료: 칸 HP · 받는 피해 배율 [물리, 화염, 폭발] · 4톤 팔레트 ---------- */
const MAT={
 wood:{n:'나무',p:['#5b3a22','#7a5030','#9a6a40','#b88a58'],hp:20,res:[1,2,1.2],basic:1},
 stone:{n:'돌',p:['#5a5650','#77726a','#938d83','#b3ada2'],hp:45,res:[1,.5,1],basic:1},
 iron:{n:'철',p:['#3d4248','#5a6068','#7c838c','#a6adb5'],hp:70,res:[.8,.8,.6],basic:1},
 steel:{n:'강철',p:['#4a5a6a','#6a7e92','#90a6ba','#c4d6e6'],tree:'gun',hp:90,res:[.7,.7,.5]},// HP 가정
 copper:{n:'구리선',p:['#6a3416','#9a4e22','#c46e34','#e89a5a'],tree:'gun',hp:30,res:[1,1,1]},
 mana:{n:'마정석',p:['#3a1e6a','#5a32a0','#8a5ad0','#c4a0f4'],tree:'magic',hp:35,res:[1,1,1]},
 rune:{n:'룬석',p:['#2a2e3a','#3e4456','#5a627a','#38e0c0'],tree:'magic',hp:40,res:[1,1,.8]},
 wtree:{n:'세계수',p:['#2e4a1e','#46682c','#62903c','#9cc860'],tree:'magic',hp:30,res:[1,1.5,1]},
 alloy:{n:'마도합금',p:['#3a2a5a','#58468a','#7e6cb8','#c8b8f8'],tree:'hybrid',hp:100,res:[.6,.6,.5]},
 lava:{n:'용암',p:['#6a1808','#c03a10','#ff7a20','#ffd060'],special:1,hp:40,res:[1,0,1]},
 mirror:{n:'거울',p:['#5a6a7a','#8aa0b4','#c0d4e4','#f4fcff'],special:1,hp:40,res:[1,1,1]},
 seed:{n:'증식 씨앗',p:['#2a4a16','#3e6a20','#5a9030','#a8e070'],special:1,hp:25,res:[1,2,1.2]},
 bomb:{n:'폭탄',p:['#2a2a2e','#3e3e44','#5a5a62','#e04a30'],special:1,hp:20,res:[1,1,1]}};
const COMMON=['wood','stone','iron'],TREE_MATS={gun:['steel','copper'],magic:['mana','rune','wtree']},SPECIALS=['lava','mirror','seed','bomb'];
/* 칸 기호 → 넣을 수 있는 재료 (총은 C=철/강철, 마법은 C=마정석, 마법화기는 C=마도합금) */
const SYM={'#':{n:'몸체·자루',ok:(m,bp)=>bp.kind==='struct'?['wood','stone','iron','steel'].includes(m)||MAT[m].special:['wood','stone','iron','steel','copper','wtree','alloy'].includes(m)},
 C:{n:'기관부',ok:(m,bp)=>bp.tree==='gun'?(m==='iron'||m==='steel'):bp.tree==='magic'?m==='mana':m==='alloy'},
 B:{n:'총열',ok:m=>m==='iron'||m==='steel'||m==='alloy'},G:{n:'손잡이',ok:m=>['wood','stone','iron','steel','wtree'].includes(m)},R:{n:'룬',ok:m=>MAT[m].tree==='magic'||m==='alloy'}};
/* ---------- 도면: 무기 (기획서 모양 그대로) ---------- */
const G=['','일반','희귀','영웅','전설','신화'],GC=['','#a3a9b0','#4aa3ff','#b77cff','#ffa53a','#ff5470'];
const RAG=['..................','..................','..................','.....#####........','......#.#.........','....######..R..R..','##########BBRBBRBB','#RR#######..R..R..','#RR###CC##BBRBBRBB','######CC##BBRBBRBB','##..######BBRBBRBB','##..GG.###....G...','....GG.###....G...','...GG...#.....G...','...GG.............','..................','..................','..................'];
const BP=[
 {id:'pistol',n:'권총',g:1,tree:'gun',kind:'weapon',rows:['.....','##BBB','#C##.','GG...','GG...']},
 {id:'wand',n:'완드',g:1,tree:'magic',kind:'weapon',rows:['.....','...RR','GG##C','...RR','.....']},
 {id:'smg',n:'기관단총',g:2,tree:'gun',kind:'weapon',rows:['.......','...#...','######B','#.#C###','#.G.#.G','..G.#.G','..G.#..']},
 {id:'staff',n:'지팡이',g:2,tree:'magic',kind:'weapon',rows:['.......','......R','.....RR','GGRGG#C','.....RR','......R','.......']},
 {id:'ar',n:'돌격소총',g:3,tree:'gun',kind:'weapon',rows:['.........','.........','...##....','#######BB','###C###..','#.G.#.G..','..G.#.G..','..G.#....','.........']},
 {id:'estaff',n:'원소 지팡이',g:3,tree:'magic',kind:'weapon',rows:['.........','.........','......R.R','R.....RRR','GGRGG#RCR','R.....RRR','......R.R','.........','.........']},
 {id:'lmg',n:'강철 폭풍',g:4,tree:'gun',kind:'weapon',sheets:2,rows:['..................','......####........','......#..#........','############BBBBBB','########CC##BBBBBB','##..GG.###..G..#.#','....GG.###..G..#.#','...GG...#......#.#','..................']},
 {id:'scepter',n:'대마법사의 홀',g:4,tree:'magic',kind:'weapon',sheets:2,rows:['..................','...............R..','...............R..','R.......##....RRR.','RGG#RGG#CC###RRCRR','R.......##....RRR.','...............R..','...............R..','..................']},
 {id:'rotary',n:'신화 중화기',g:5,tree:'gun',kind:'weapon',sheets:4,guess:1,rows:RAG.map(r=>r.replace(/R/g,'B'))},// 기획서 미정 → 라그나로크 모양에서 룬을 총열로 (가정)
 {id:'worldtree',n:'세계수 지팡이',g:5,tree:'magic',kind:'weapon',sheets:4,rows:['..................','..................','..................','..............RR..','.............RRRR.','............RR#RRR','RR......RR..R.#.RR','##......##....#...','##GG#R##CC#RGG#RCR','##GG#R##CC#RGG#RCR','##......##....#...','RR......RR..R.#.RR','............RR#RRR','.............RRRR.','..............RR..','..................','..................','..................']},
 {id:'ragnarok',n:'라그나로크',g:5,tree:'hybrid',kind:'weapon',sheets:4,rows:RAG},
 /* 건물 도면 — 기획서엔 모양이 없어서 전부 가정 */
 {id:'wall',n:'벽',g:1,tree:'common',kind:'struct',rows:['#####','#####','#####','#####'],place:'wall'},
 {id:'pillar',n:'기둥',g:1,tree:'common',kind:'struct',rows:['#','#','#','#','#','#'],place:'wall'},
 {id:'floor',n:'바닥',g:1,tree:'common',kind:'struct',rows:['#####','#####','#####','#####','#####'],place:'floor'},
 {id:'stairs',n:'계단',g:1,tree:'common',kind:'struct',rows:['...#','..##','.###','####'],place:'stairs'},
 {id:'hwall',n:'높은 벽',g:2,tree:'common',kind:'struct',rows:['#.#.#','#####','#####','#####','#####','#####'],place:'wall'},
 {id:'trap',n:'가시 함정',g:2,tree:'common',kind:'struct',rows:['#.#','###','#.#'],place:'trap'},
 {id:'cannon',n:'대포',g:2,tree:'gun',kind:'struct',rows:['..BB.','.BBB.','##C##','#####','#.#.#'],place:'turret',tur:'cannon'},
 {id:'barrier',n:'결계석',g:2,tree:'magic',kind:'struct',rows:['..R..','.RRR.','RRCRR','.###.','#####'],place:'turret',tur:'barrier'},
 {id:'summon',n:'소환진',g:3,tree:'magic',kind:'struct',rows:['.R.R.','RR#RR','.#C#.','RR#RR','.R.R.'],place:'turret',tur:'summon'},
 {id:'railtur',n:'마도포',g:4,tree:'hybrid',kind:'struct',rows:['...BBBB','..RBBBB','#RCC#..','###C#..','#.###..','#.#.#..'],place:'turret',tur:'rail'}];
const BPI={};BP.forEach(b=>{BPI[b.id]=b;b.cells=[];b.rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='.')b.cells.push([r,c,ch]);}));b.N=b.cells.length;});
/* ---------- 무기 수치 (기획서) ---------- */
const WPN={pistol:{dmg:18,rps:4,mag:12,hand:1,note:'한 손 · 이동 사격 보너스'},smg:{dmg:12,rps:12,mag:30},ar:{dmg:22,rps:9,mag:30,scope:1,note:'조준경'},
 lmg:{dmg:26,rps:14,mag:100,bipod:1,note:'정조준(양각대) 반동 −50%'},rotary:{dmg:30,rps:20,mag:200,spin:.45,guess:1,note:'예열 후 초당 20발 (가정)'},
 ragnarok:{dmg:40,rps:10,mana:2,shell:6,note:'6발마다 마도 포탄 400, 반경 3m'},
 wand:{dmg:30,rps:2,mana:8,hand:1,note:'한 손'},staff:{dmg:45,rps:1.5,mana:10},estaff:{dmg:60,rps:1.2,mana:12,elem:1,note:'원소 선택 (F)'},
 scepter:{dmg:90,rps:1,mana:15,pierce:1,note:'관통'},worldtree:{dmg:120,rps:1,mana:15,summon:2,note:'소환수 2기 · 재생 장판'}};
/* ---------- 작업대 ---------- */
const SHAPES={1:[[[0,0]]],2:[[[0,0],[0,1]]],3:[[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],4:[[[0,0],[0,1],[0,2],[0,3]],[[0,0],[0,1],[1,0],[1,1]],[[0,0],[0,1],[0,2],[1,1]],[[0,0],[1,0],[2,0],[2,1]],[[0,1],[1,1],[2,1],[2,0]],[[0,1],[0,2],[1,0],[1,1]],[[0,0],[0,1],[1,1],[1,2]]]};
const PIECE_P=[.05,.2,.35,.4],PIECE_COST={1:1,2:2,3:2,4:3},TRAITS=[{id:'thorn',n:'가시 5 반사'},{id:'regen',n:'초당 1 재생'},{id:'guard',n:'받는 피해 −10%'}];
/* ---------- 적 (기획서) ---------- */
const EN={
 adv:{n:'떠돌이 변이체',drop:['wood','stone'],hp:60,cost:1,spd:1.7,dmg:8,rate:1.1,model:'riftAdv',note:'물량 · 근접 8',target:'1층'},
 knight:{n:'틈새 기사',drop:['iron','steel'],hp:400,cost:5,spd:1.25,dmg:14,rate:1.3,model:'riftKnight',front:.5,noKB:1,note:'정면 피해 −50% · 넉백 무시',target:'성문'},
 priest:{n:'깨진 후광 사제',drop:['mana','rune'],hp:150,cost:3,spd:1.3,dmg:5,rate:1.5,model:'riftPriest',heal:30,healR:6,back:1,note:'반경 6m 아군 초당 30 회복',target:'후방'},
 archer:{n:'변이 군인',drop:['iron','copper'],hp:80,cost:2,spd:1.5,dmg:6,rate:1.6,model:'riftSoldier',range:25,note:'사거리 25m',target:'고층·플레이어'},
 mage:{n:'방독면 술사',drop:['rune','mana'],hp:120,cost:3,spd:1.3,dmg:10,rate:2.2,model:'riftMage',range:22,ward:4,note:'반경 4m 마법 피해 −50% 결계',target:'고층'},
 dwarf:{n:'변이 진압경찰',drop:['stone','iron'],hp:200,cost:4,spd:1.4,dmg:12,rate:1.2,model:'riftRiot',wallX:3,tunnel:1,note:'기둥·벽 피해 ×3 · 땅굴',target:'기둥·지하'},
 ladder:{n:'사다리병',drop:['wood'],hp:120,cost:2,spd:1.6,dmg:8,rate:1.2,model:'ladder',ladder:1,note:'벽에 사다리 (HP 50)',target:'중층'},
 catapult:{n:'투석기',drop:['stone','wood'],hp:800,cost:8,spd:.7,dmg:60,rate:5,range:40,siege:1,note:'사거리 40m · 가장 높은 구조물 · 폭발',target:'고층'},
 tower:{n:'공성탑',drop:['wood','iron'],hp:2000,cost:15,spd:.55,dmg:0,rate:9,siege:1,minW:10,note:'고층에 다리',target:'고층'},
 paladin:{n:'기동 성기사단장',hp:6000,cost:0,spd:1.6,dmg:40,rate:1.6,model:'riftPaladin',boss:1,front:.5,noKB:1,note:'돌진 · 방패 충격파'},
 warrior:{n:'철거반장',hp:5000,cost:0,spd:1.9,dmg:35,rate:1.2,model:'riftWarrior',boss:2,noKB:1,note:'불꽃 대검 돌진'},
 hmage:{n:'변전소 대마법사',hp:5000,cost:0,spd:1.4,dmg:30,rate:2.4,model:'riftArchmage',boss:2,range:26,note:'화염구'},
 saint:{n:'구급 성녀',hp:5000,cost:0,spd:1.4,dmg:8,rate:2,model:'riftSaint',boss:2,heal:120,healR:9,back:1,note:'파티 회복 — 먼저 잡기'},
 warden:{n:'보급창 경비병',drop:['iron','steel'],hp:320,cost:0,xp:6,spd:1.55,dmg:12,rate:1.1,model:'riftRiot',noKB:1,guardOnly:1,note:'보급 상자 전용 · 하나를 치면 무리째 달려옴'},
 wardenH:{n:'보급창 중갑병',drop:['steel','iron'],hp:700,cost:0,xp:12,spd:1.3,dmg:20,rate:1.4,model:'riftKnight',front:.5,noKB:1,guardOnly:1,note:'철·황금 상자 전용 · 정면 피해 −50%'},
 supply:{n:'보급병',hp:260,cost:0,xp:8,spd:2.3,dmg:0,rate:9,model:'riftSoldier',runner:1,life:40,note:'공격 안 함 · 성 밖을 돌다 40초 뒤 도망 · 처치하면 재료를 바닥에 떨굼 (상자 보상의 절반, 직접 주워야 함)'},
 rogue:{n:'택배 도적',hp:5000,cost:0,spd:2.6,dmg:28,rate:.8,model:'riftRogue',boss:2,jump:1,note:'벽을 넘어옴'}};
const THEMES={swarm:{n:'물량',w:{adv:.8,ladder:.2}},order:{n:'기사단',w:{knight:.5,priest:.2,adv:.3}},range:{n:'원거리',w:{archer:.45,mage:.3,priest:.1,adv:.15}},
 siege:{n:'공성',w:{dwarf:.3,ladder:.25,catapult:.3,tower:.15}},mix:{n:'혼합',w:{adv:.25,knight:.15,priest:.1,archer:.15,mage:.1,dwarf:.1,ladder:.1,catapult:.05}}};
// 50웨이브: 곡선은 20웨이브 기준 그대로, 진행도 q = waveP(w) 로 늘림 (1웨이브 1 → 50웨이브 20)
const MAXW=50,BOSS_W=25,waveP=w=>1+(w-1)*19/(MAXW-1);
const budget=w=>{const q=waveP(w);return Math.round(10+6*q+.5*q*q);},hpMul=w=>1+.08*(waveP(w)-1),dirCount=w=>{const q=waveP(w);return q<=4?1:q<=11?2:3;};
/* ---------- 층 ---------- */
const FLOORS=[{id:'f1',n:'1층',y0:-1,y1:3,eff:'거치 무기 반동 −40% · 대포 정확도 +20% · 함정 연계'},{id:'mid',n:'2층',y0:3,y1:6,eff:'근접 적이 못 닿음 (사다리 제외) · 사거리 +10%'},{id:'top',n:'3층',y0:6,y1:99,eff:'사거리 +25% · 치명타 +15% · 번개 +20% · 미사일 조준 +30% · 건설비 +50%'}];
/* ---------- 카드 (r: 0 일반 1 희귀 2 영웅 3 전설) ---------- */
const CARDS=[
 {id:'rapid',n:'연사 장치',t:'gun',r:0,max:3,d:'공속 +10%'},{id:'pierce',n:'관통탄',t:'gun',r:1,max:3,d:'관통 +1'},{id:'crit',n:'치명 조준경',t:'gun',r:2,max:3,d:'치명타 +8%'},
 {id:'he',n:'고폭 탄두',t:'cannon',r:0,max:3,d:'폭발 범위 +15%'},{id:'kb',n:'넉백 강화',t:'cannon',r:1,max:3,d:'넉백 +20%'},{id:'incen',n:'소이탄',t:'cannon',r:2,max:3,d:'착탄 시 화상'},
 {id:'frost',n:'서리 지속',t:'elem',r:0,max:3,d:'빙결 +0.5초'},{id:'combo',n:'연계 증폭',t:'elem',r:1,max:3,d:'연계 피해 +25%'},{id:'chain',n:'연쇄 번개',t:'elem',r:2,max:3,d:'전이 +1'},
 {id:'smore',n:'소환수 +1',t:'summon',r:2,max:3,d:'소환수 +1'},{id:'shp',n:'소환수 체력',t:'summon',r:0,max:3,d:'소환수 체력 +20%'},{id:'scd',n:'재소환 단축',t:'summon',r:1,max:3,d:'재소환 시간 −15%'},
 {id:'shield',n:'보호막',t:'barrier',r:0,max:3,d:'보호막 +15%'},
 {id:'corearm',n:'코어 장갑',t:'common',r:0,max:3,d:'코어 HP +10%'},{id:'magnet',n:'자석',t:'common',r:1,max:3,d:'드랍 +5%p'},{id:'sense',n:'설계 감각',t:'common',r:0,max:3,d:'경험치 +10%'},
 {id:'bench',n:'넓은 작업대',t:'common',r:2,max:2,d:'트레이 +1'},{id:'tidy',n:'정리정돈',t:'common',r:1,max:3,d:'무료 리롤 +1'},
 {id:'mason',n:'석공',t:'common',r:0,max:3,d:'돌 칸 HP +12%'},{id:'smith',n:'철 단련',t:'common',r:0,max:3,d:'철 칸 HP +10%'},{id:'bind',n:'목재 결속',t:'common',r:0,max:3,d:'나무 칸 HP +12%'},
 {id:'p_lava',n:'용암 물감',t:'paint',r:1,max:3,d:'트레이에 용암 조각 (10/15/20%)'},{id:'p_mirror',n:'거울 물감',t:'paint',r:1,max:3,d:'트레이에 거울 조각'},
 {id:'p_seed',n:'증식 씨앗 물감',t:'paint',r:2,max:3,d:'트레이에 증식 씨앗 조각'},{id:'p_bomb',n:'폭탄 물감',t:'paint',r:2,max:3,d:'트레이에 폭탄 조각'},
 {id:'supply',n:'보급 도면',t:'bp',r:1,max:99,d:'완성 도면 1장'},{id:'legbp',n:'전설 도면',t:'bp',r:3,max:99,d:'전설 도면 조각 1장'},{id:'magitech',n:'마도공학',t:'bp',r:3,max:1,d:'마법화기 구조물(마도포) 완성 도면 1장'}];
const EVOS=[{id:'napalm',n:'네이팜 포격',a:'incen',b:'he',d:'착탄 지점 3초 불장판'},{id:'thunder',n:'뇌전탄',a:'chain',b:'rapid',d:'5발마다 번개 전이'},
 {id:'magma',n:'마그마 장갑',a:'p_lava',b:'smith',d:'철 칸 화염 면역 + 접촉 화상'},{id:'living',n:'살아있는 성벽',a:'p_seed',b:'bind',d:'나무 칸이 2초마다 인접 칸 재생'}];
const RARITY=[{n:'일반',p:.6,c:'#c8c8c8'},{n:'희귀',p:.28,c:'#4aa3ff'},{n:'영웅',p:.1,c:'#b77cff'},{n:'전설',p:.02,c:'#ffb020'}];
const CARD_TREE={gun:'gun',cannon:'gun',elem:'magic',summon:'magic',barrier:'magic'};
/* ---------- 궁극기 ---------- */
const ULTS=[{id:'frost',n:'빙결 · 절대 영도',tree:'magic',col:'#8fd8ff',dmg:[2000,3500],d:'바닥이 얼며 퍼지고 → 얼음 결정 → 산산조각'},
 {id:'meteor',n:'화염 · 메테오',tree:'magic',col:'#ff7a30',dmg:[4000,6000],d:'마법진 → 운석 낙하 → 폭발 · 넉백 · 화상'},
 {id:'thunder',n:'번개 · 천벌의 뇌격',tree:'magic',col:'#c890ff',dmg:[1200,1800],d:'먹구름 → 적마다 낙뢰 → 거대 낙뢰 + 연쇄'},
 {id:'gatling',n:'레일 개틀링 · 오버드라이브',tree:'gun',col:'#40f0d0',dmg:[180,260],d:'예열 → 1.55초간 초당 60발'},
 {id:'swarm',n:'스웜 미사일 · 일제 사격',tree:'gun',col:'#ffc060',dmg:[1100,1500],d:'적마다 조준 → 미사일 14발 동시 착탄'},
 {id:'railcannon',n:'레일캐논 · 관통 사격',tree:'gun',col:'#40f0d0',dmg:[9000,12000],d:'코일 4단 충전 → 일직선 빔'}];
/* ---------- 메타 해금 (잉크) — 비용은 가정 ---------- */
const META=[{id:'startmat',n:'시작 재료 +50%',cost:60,max:3},{id:'corehp',n:'코어 HP +15%',cost:80,max:3},{id:'reroll',n:'카드 리롤 +1',cost:100,max:2},
 {id:'bp_smg',n:'빈 도면: 기관단총',cost:120,bp:'smg'},{id:'bp_staff',n:'빈 도면: 지팡이',cost:120,bp:'staff'},{id:'bp_hwall',n:'빈 도면: 높은 벽',cost:90,bp:'hwall'},
 {id:'bp_cannon',n:'빈 도면: 대포',cost:150,bp:'cannon'},{id:'bp_barrier',n:'빈 도면: 결계석',cost:150,bp:'barrier'},{id:'bp_trap',n:'빈 도면: 가시 함정',cost:90,bp:'trap'},
 {id:'bp_ar',n:'빈 도면: 돌격소총',cost:220,bp:'ar'},{id:'bp_estaff',n:'빈 도면: 원소 지팡이',cost:220,bp:'estaff'},{id:'bp_summon',n:'빈 도면: 소환진',cost:200,bp:'summon'},
 {id:'flip',n:'조각 뒤집기',cost:150},{id:'tray',n:'트레이 +1',cost:180},{id:'custom',n:'커스텀 도면 (슬롯 3)',cost:300}];
/* ---------- 성 밖 나쁜 공기: 초당 손실 = base + k × 나가 있은 초 (30초면 2.9/초, 누적 약 51) ---------- */
const AIR={dmgM:1.5,dmgR:2,base:.5,k:.08,rec:3};/* 성 밖: 근접 피해 배수, 원거리 피해 배수, 공기 손실 기본/초, 증가/초, 복귀 회복 배수 */
const START_BP=['pistol','wand','wall','pillar','floor','stairs'];
const START_INV={wood:30,stone:20,iron:14,steel:2,copper:2,mana:2,rune:2,wtree:0,alloy:0};
return {AIR,MAT,COMMON,TREE_MATS,SPECIALS,SYM,G,GC,BP,BPI,WPN,SHAPES,PIECE_P,PIECE_COST,TRAITS,EN,THEMES,budget,hpMul,dirCount,MAXW,BOSS_W,waveP,FLOORS,CARDS,EVOS,RARITY,CARD_TREE,ULTS,META,START_BP,START_INV};})();
