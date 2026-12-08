/* 기획서 v2 (2026-12-08) + 화기 4파츠 설계 (parts_bp, 2026-12-09): 파츠 · 등급 도면 · 조립 수치 · 세트 궁극기 · 조각 뽑기 · 합체 특성
   화기 = 몸통(반동·열) + 총열(피해·발당 열) + 탄창(장탄·연사·탄 효과) + 조준점(정확도·사거리)
   마법 = 자루 + 헤드 + 코어 + 정령(4번째: 무기를 들고 있는 동안 따라다니며 기존 원소·소환 효과를 씀) */
(function(){'use strict';const D=window.D;
const GRADE=[null,{n:'일반',mul:1,c:'#c8c8c8'},{n:'희귀',mul:1.15,c:'#4aa3ff'},{n:'영웅',mul:1.3,c:'#b77cff'},{n:'전설',mul:1.5,c:'#ffb020'},{n:'신화',mul:1.8,c:'#ff5470'}];
// 도면 크기 (세로×가로) — 슬롯별, 등급 1~4 (5 = 4와 같음 + 신화 재료 칸). sight = 화기 조준점 / 마법 정령 (코어와 같은 사다리)
const SIZE={ammo:[0,[3,3],[3,3],[5,5],[5,5]],muzzle:[0,[3,3],[3,5],[5,5],[5,7]],body:[0,[5,5],[5,7],[7,7],[9,9]],sight:[0,[3,3],[3,3],[5,5],[5,5]]};
const SLOTN={body:'몸통',muzzle:'총열',ammo:'탄창',sight:'조준점'},SLOTM={body:'자루',muzzle:'헤드',ammo:'코어',sight:'정령'};
const SLOTS=['body','muzzle','ammo','sight'];
/* 도면 g = [일반, 희귀, 영웅, 전설] (신화 = 전설 + m5 칸) — 화기·마법 1~3번째는 설계 페이지 그대로. 총구는 오른쪽, 탄두·렌즈는 위쪽
   화기 a = 설계 수치: 몸통 rec 반동 · cap 열 용량 · cool 초당 냉각 / 총열 dmg 피해 · pel 산탄 수 · crit 치명 배율 · heat 발당 열 /
   탄창 mag 장탄 · rps 초당 발사 · rl 재장전 초 / 조준점 hip·ads 퍼짐(도) · rng 유효 사거리(m) · adsT 조준 시간 */
const P=[
 {id:'pistol',n:'권총',line:'gun',slot:'body',a:{rec:2,cap:100,cool:40},st:{hand:1,move:1},f:'이동 사격 퍼짐 없음 · 무기 교체 0.2초',model:'pistol',m5:[[3,2],[3,3]],g:[
  ['.....','####.','#C##.','GG...','GG...'],['.......','######.','#C####.','GG.#...','GG.....'],
  ['.......','######.','#CC####','GG..#..','GG.##..','GG.....','.......'],
  ['.........','.........','########.','##CC#####','GG..#....','GG.##....','GG.......','GG.......','.........']]},
 {id:'smg',n:'기관단총',line:'gun',slot:'body',a:{rec:1.5,cap:90,cool:45},st:{hand:2,moveSp:.7},f:'빨리 달아오르고 빨리 식음 · 이동 중 퍼짐 −30%',model:'smg',m5:[[4,3],[4,4]],g:[
  ['.....','.....','#####','#C###','G...G'],['.......','..##...','#######','##C####','G.....G'],
  ['.......','.###...','#######','##CC###','G.....G','G.....G','.......'],
  ['.........','.........','..###....','#########','###CC####','GG.....G.','GG.....G.','.........','.........']]},
 {id:'rifle',n:'소총',line:'gun',slot:'body',a:{rec:3,cap:120,cool:30},st:{hand:2,adsRec:.6,hotSp:.8},f:'조준 중 반동 −40% · 열 때문에 늘어나는 퍼짐 −20%',model:'ar',m5:[[4,3],[4,4]],g:[
  ['.....','##...','#####','##C##','G...G'],['.......','###....','#######','##C####','.G....G'],
  ['.......','.......','###....','#######','##CC###','#G....G','.G....G'],
  ['.........','.........','###......','#########','###CC####','##G.....G','..G.....G','..G.....G','.........']]},
 {id:'lmg',n:'기관총',line:'gun',slot:'body',a:{rec:4,cap:220,cool:20},st:{hand:2,bipod:.5,hotRps:.2,slowMove:.2},f:'거치(벽 위·앉기) 반동 −50% · 열 50%부터 연사 +20% · 이동 −20%',model:'lmg',m5:[[3,3],[3,4],[3,5]],g:[
  ['.GGG.','#####','##CC#','#####','G....'],['..GGG..','#######','##CC###','#######','G......'],
  ['.......','.GGGG..','#######','##CCC##','#######','G.....#','G.....#'],
  ['.........','..GGGG...','#########','###CCC###','#########','GG......#','GG......#','G........','.........']]},
 {id:'barrel',n:'일반 총열',line:'gun',slot:'muzzle',a:{dmg:20,pel:1,crit:2,heat:6},mz:{recK:.9},f:'피해 편차 없음 · 반동 −10%',m5:[[2,5],[2,6]],g:[
  ['...','BBB','...'],['....#','BBBBB','.....'],['.....','....#','BBBBB','.###.','.....'],['.......','.....##','BBBBBBB','.####.#','.......']]},
 {id:'shotgun',n:'산탄 총열',line:'gun',slot:'muzzle',a:{dmg:8,pel:6,crit:1.5,heat:10},mz:{close:.3,kb:1},f:'유효 사거리 절반 안에서 피해 +30% · 넉백',m5:[[1,6],[2,6],[3,6]],g:[
  ['.BB','BBB','.BB'],['...BB','BBBBB','...BB'],['...BB','..BBB','BBBBB','..BBB','...BB'],['....BBB','...BBBB','BBBBBBB','...BBBB','....BBB']]},
 {id:'sniper',n:'저격 총열',line:'gun',slot:'muzzle',a:{dmg:48,pel:1,crit:3,heat:16},mz:{pierce:1,recK:1.5},f:'관통 +1 · 반동 ×1.5',m5:[[1,5],[3,6]],g:[
  ['##.','BBB','...'],['###..','BBBBB','.....'],['.....','####.','.#.#.','BBBBB','.....'],['.......','######.','.#..#..','BBBBBBB','......#']]},
 {id:'grenade',n:'유탄 총열',line:'gun',slot:'muzzle',a:{dmg:40,pel:1,crit:1,heat:20},mz:{lob:1,expl:1.5,kb:1,siege:2},f:'곡사 · 폭발 반경 1.5m · 넉백 · 공성 병기와 건물에 ×2',m5:[[2,5],[3,5]],g:[
  ['...','BBB','###'],['.....','BBBBB','####.'],['.....','BBBBB','#####','####.','.....'],['....#..','BBBBBBB','######.','######.','.......']]},
 {id:'ap',n:'철갑 탄창',line:'gun',slot:'ammo',col:'#d6dde4',a:{mag:24,rps:8,rl:2},am:{pierce:1,ignFront:1},f:'관통 +1 · 방패병 방어 무시',m5:[[0,2],[1,2]],g:[
  ['.T.','.#.','.#.'],['.T.','.#.','###'],['..T..','..T..','..#..','..#..','.###.'],['..T..','..T..','.###.','.###.','#####']]},
 {id:'incend',n:'소이 탄창',line:'gun',slot:'ammo',col:'#ff8a30',a:{mag:30,rps:9,rl:2.2},am:{burn:3},f:'화상 초당 3 × 3초, 3번까지 겹침',m5:[[0,0],[0,1],[0,2]],g:[
  ['T..','##.','.##'],['TT.','##.','.##'],['TT...','###..','.###.','..###','...##'],['TTT..','####.','.####','..###','...##']]},
 {id:'explo',n:'폭발 탄창',line:'gun',slot:'ammo',col:'#ff5a3a',a:{mag:16,rps:5,rl:2.6},am:{expl:1,explDmg:.6,kb:1},f:'착탄 소폭발 반경 1m, 피해 60%',m5:[[0,1],[0,2],[0,3]],g:[
  ['TTT','###','...'],['TTT','###','#.#'],['TTTTT','#####','#####','.###.','.....'],['TTTTT','#####','#####','#####','.#.#.']]},
 {id:'shock',n:'전격 탄창',line:'gun',slot:'ammo',col:'#60e0ff',a:{mag:40,rps:12,rl:2.4},am:{chain:2,chainDmg:.5,every:5},f:'5발마다 연쇄 번개 2명, 피해 50%',m5:[[0,1],[0,2],[0,3]],g:[
  ['.T.','###','.#.'],['.T.','###','###'],['..T..','.###.','#####','#####','.###.'],['.TTT.','#####','##.##','#####','.###.']]},
 {id:'iron',n:'가늠쇠',line:'gun',slot:'sight',a:{hip:3,ads:1,rng:30,adsT:.12},sg:{adsFree:1},f:'조준 중 이동 속도 감소 없음',m5:[[0,1],[0,3]],g:[
  ['L.L','###','.#.'],['L.L','###','#.#'],['.L.L.','.L.L.','#####','.#.#.','.....'],['.L.L.','.L.L.','#####','.###.','.#.#.']]},
 {id:'dot',n:'도트 사이트',line:'gun',slot:'sight',a:{hip:2.5,ads:.6,rng:40,adsT:.18},sg:{hotSp:.7},f:'열 때문에 늘어나는 퍼짐 −30%',m5:[[2,2]],g:[
  ['###','#L#','#.#'],['###','#L#','###'],['.....','.###.','#LLL#','.###.','.#.#.'],['.###.','#.L.#','#LLL#','#.L.#','.###.']]},
 {id:'scope',n:'배율 스코프',line:'gun',slot:'sight',a:{hip:4,ads:.2,rng:70,adsT:.35},sg:{scope:1,crit:.15},f:'3배 확대 · 약점 표시 · 치명 확률 +15%',m5:[[1,4],[2,4]],g:[
  ['...','L#L','.#.'],['...','L#L','#.#'],['.....','L###L','L###L','.#.#.','.....'],['L...L','L###L','L###L','.#.#.','.###.']]},
 {id:'laser',n:'레이저 표적기',line:'gun',slot:'sight',col:'#ff4a4a',a:{hip:1.5,ads:.8,rng:35,adsT:.1},sg:{mark:3},f:'맞힌 적 표식 3초: 받는 피해 +10%',m5:[[1,4],[2,4]],g:[
  ['...','##L','...'],['...','##L','##.'],['.....','###LL','###..','.#...','.....'],['.....','###LL','####L','###..','.#...']]},
 {id:'wand',n:'완드',line:'magic',slot:'body',st:{hand:1,dmg:30,rps:2,mana:8},model:'wand',m5:[[4,6],[4,7]],g:[
  ['.....','...##','GG###','...##','.....'],['.......','....##.','GGG####','....##.','.......'],
  ['.......','.....#.','....###','GGG##C#','....###','.....#.','.......'],
  ['.........','.........','......##.','.....####','GGG###CC#','.....####','......##.','.........','.........']]},
 {id:'staff',n:'지팡이',line:'magic',slot:'body',st:{hand:2,dmg:45,rps:1.5,mana:10},model:'staff',model3:'estaff',model5:'worldtree',m5:[[4,7],[0,7],[8,7]],g:[
  ['....#','....#','G#G##','....#','....#'],['......#','.....##','G##G###','.....##','......#'],
  ['.....##','......#','.....##','G#G##C#','.....##','......#','.....##'],
  ['.......##','........#','........#','.......##','GG#GG##C#','.......##','........#','........#','.......##']]},
 {id:'scepter',n:'홀',line:'magic',slot:'body',st:{hand:1,dmg:90,rps:1,mana:15,pierce:1},model:'scepter',m5:[[4,5],[1,5],[7,5]],g:[
  ['..#..','.###.','GG###','.###.','..#..'],['....#..','...###.','GG##C##','...###.','....#..'],
  ['....#..','...###.','...#.#.','GG##C##','...#.#.','...###.','....#..'],
  ['.........','.....#...','....###..','...##.##.','GG###C###','...##.##.','....###..','.....#...','.........']]},
 {id:'proj',n:'투사체',line:'magic',slot:'muzzle',mz:{},m5:[[2,5],[2,6]],g:[
  ['...','RRR','...'],['.....','RRRRR','.....'],['...R.','...RR','RRRRR','...RR','...R.'],['....R..','R...RR.','RRRRRRR','R...RR.','....R..']]},
 {id:'beam',n:'빔',line:'magic',slot:'muzzle',mz:{beam:1,dmg:.7},m5:[[2,5],[2,6]],g:[
  ['.R.','RRR','.R.'],['.R.R.','RRRRR','.R.R.'],['.R.R.','.R.R.','RRRRR','.R.R.','.R.R.'],['.R.R.R.','.R.R.R.','RRRRRRR','.R.R.R.','.R.R.R.']]},
 {id:'field',n:'장판',line:'magic',slot:'muzzle',mz:{field:2,fieldT:2,dmg:.4,slow:.2},m5:[[0,3],[4,3],[2,0],[2,6]],g:[
  ['RRR','R.R','RRR'],['RRRRR','R...R','RRRRR'],['.RRR.','RR.RR','R...R','RR.RR','.RRR.'],['.RRRRR.','RR...RR','R.....R','RR...RR','.RRRRR.']]},
 {id:'chain',n:'연쇄',line:'magic',slot:'muzzle',mz:{bounce:3,bounceDmg:.7},m5:[[2,2],[2,4]],g:[
  ['RR.','.R.','.RR'],['RR...','.RRR.','...RR'],['RRR..','R.R..','RRRRR','..R.R','..RRR'],['RRR.RRR','R.R.R.R','RRRRRRR','..R.R..','..RRR..']]},
 {id:'fire',n:'화염 코어',line:'magic',slot:'ammo',am:{elem:'fire'},col:'#ff7a30',m5:[[3,2],[2,2]],g:[
  ['.C.','CCC','CCC'],['C.C','CCC','CCC'],['..C..','.CC..','.CCC.','CCCCC','.CCC.'],['.C..C','.CC.C','.CCCC','CCCCC','.CCC.']]},
 {id:'ice',n:'빙결 코어',line:'magic',slot:'ammo',am:{elem:'ice'},col:'#8fd8ff',m5:[[2,1],[2,2],[2,3]],g:[
  ['CCC','.C.','CCC'],['C.C','CCC','C.C'],['..C..','C.C.C','CCCCC','C.C.C','..C..'],['C.C.C','CCCCC','.CCC.','CCCCC','C.C.C']]},
 {id:'bolt',n:'번개 코어',line:'magic',slot:'ammo',am:{elem:'light',chain:1},col:'#c890ff',m5:[[2,2]],g:[
  ['.CC','.C.','CC.'],['.CC','CCC','CC.'],['...CC','..CC.','.CCC.','.CC..','CC...'],['..CCC','.CCC.','CCCCC','.CCC.','CCC..']]},
 {id:'summonc',n:'소환 코어',line:'magic',slot:'ammo',am:{summon:.2},col:'#a868ff',m5:[[0,2],[1,2]],g:[
  ['.C.','CCC','C.C'],['CCC','CCC','C.C'],['..C..','.CCC.','CCCCC','.CCC.','.C.C.'],['.CCC.','.CCC.','CCCCC','.CCC.','CC.CC']]},
 /* 정령 (마법 4번째) — 이름·색·효과는 위 코어 4종 그대로. 도면은 코어 도면 사다리(3×3 → 5×5)를 따라 내가 그림 (R 룬 몸 + C 원소 핵).
    sp: el = 쓰는 원소 효과(게임에 이미 있는 것), cd = 발동 간격(초), r = 효과 거리(m), dmg = 무기 피해 대비 배율 */
 {id:'sp_fire',n:'화염 정령',line:'magic',slot:'sight',col:'#ff7a30',sp:{el:'fire',cd:1.2,r:30,dmg:.25},f:'조준한 적에게 작은 불탄 자동 발사 (화상 · 빙결 적에 증기 폭발)',m5:[[1,1]],g:[// 추정: cd 1.2초 · 사거리 30m · 피해 25%
  ['.C.','RCR','.R.'],['.C.','RCR','RRR'],['..C..','.CCC.','RRCRR','.RRR.','..R..'],['.C.C.','.CCC.','RRCRR','RRRRR','.R.R.']]},
 {id:'sp_ice',n:'빙결 정령',line:'magic',slot:'sight',col:'#8fd8ff',sp:{el:'ice',cd:.8,r:5,dmg:.08},f:'주변 적에게 빙결 효과 (둔화 30% · 3타 빙결)',m5:[[2,2]],g:[// 추정: cd 0.8초 · 반경 5m · 피해 8%
  ['C.C','RCR','.R.'],['C.C','RCR','RRR'],['.C.C.','.C.C.','RRCRR','.RRR.','..R..'],['.C.C.','CCCCC','RRCRR','RRRRR','.R.R.']]},
 {id:'sp_bolt',n:'번개 정령',line:'magic',slot:'sight',col:'#c890ff',sp:{el:'light',cd:2.5,r:12,dmg:.5},f:'주기적으로 근처 적에게 번개 (전이 · 젖은 적에 번짐)',m5:[[2,2],[0,3]],g:[// 추정: cd 2.5초 · 반경 12m · 피해 50%
  ['.CC','RC.','RR.'],['.CC','RC.','RRR'],['...CC','..CC.','RRCRR','.RRR.','..R..'],['..CCC','.CCC.','RRCRR','RRRRR','.R.R.']]},
 {id:'sp_summon',n:'소환 정령',line:'magic',slot:'sight',col:'#a868ff',sp:{el:'summon',cd:12,r:3},f:'작은 소환수를 부름 (최대 수는 소환 규칙 그대로)',m5:[[1,2]],g:[// 추정: cd 12초 (재소환 단축 카드 적용)
  ['.C.','RCR','R.R'],['.C.','RCR','RRR'],['.C.C.','.CCC.','RRCRR','.RRR.','.R.R.'],['.C.C.','.CCC.','RRCRR','RRRRR','RR.RR']]}];
const PI={};P.forEach(p=>PI[p.id]=p);
// 장착 안 한 칸의 화기 기본값 — 추정: 설계에 없음 (빈 칸은 가장 약한 파츠보다 조금 약하게)
const GUN_DEF={muzzle:{dmg:12,pel:1,crit:1.5,heat:6},ammo:{mag:12,rps:3,rl:1.6},sight:{hip:3.5,ads:1.2,rng:25,adsT:.15}};
// 열 규칙 (설계 페이지 그대로): 40%부터 퍼짐 최대 ×2.5 · 100% 과열 1.5초 · 0.4초 뒤 냉각 · 재장전 −40% · 달아오름 70~99% 피해 +15% · 완벽 냉각 90%↑ 재장전 → 0, 다음 5발 치명 +20% · 사거리 넘으면 2배 거리까지 −60%
const HEAT={spread0:.4,spreadMax:1.5,over:1.5,delay:.4,reload:.4,hot:.7,hotDmg:.15,perfect:.9,perfN:5,perfCrit:.2,fall:.6,
 move:1.5};// 추정: move = 걸으며 쏠 때 퍼짐 배율 (설계엔 기관단총 −30%·권총 없음만 있음)
const DEG=.25*Math.PI/180;// 추정: 설계 퍼짐(도) → 게임 조준 흔들림 폭 (가늠쇠 허리 3° = 예전 기본 퍼짐과 비슷하게)
const REC=1/2.5;// 추정: 설계 반동 수치 → 화면 튐 배율 (소총 3 = ×1.2)
// 2파츠 궁합 6종 (설계 그대로)
const PAIRS=[{id:'breath',a:'sniper',b:'scope',n:'숨 참기',d:'조준 1초 유지 후 첫 발 피해 +30%, 흔들림 0'},{id:'storm',a:'shotgun',b:'smg',n:'근접 폭풍',d:'넉백 +50%, 이동 사격 퍼짐 없음'},
 {id:'barrage',a:'lmg',b:'shock',n:'탄막',d:'열 50% 이상에서 연쇄 +1명'},{id:'cluster',a:'grenade',b:'explo',n:'집속',d:'폭발할 때 작은 폭탄 3개가 튐'},
 {id:'hunter',a:'pistol',b:'laser',n:'사냥꾼',d:'표식 걸린 적에게 치명 확률 +15%'},{id:'precise',a:'rifle',b:'dot',n:'정밀 사격',d:'조준 중 3발째마다 치명 확정'}];
function rowsFor(id,g){return PI[id].g[Math.min(4,Math.max(1,g))-1];}
function connected(rows){const cells=[];rows.forEach((r,i)=>[...r].forEach((ch,j)=>{if(ch!=='.')cells.push(i+','+j);}));if(!cells.length)return false;const S=new Set(cells),seen=new Set([cells[0]]),q=[cells[0]];
  while(q.length){const [r,c]=q.pop().split(',').map(Number);for(const k of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(r+k[0])+','+(c+k[1]);if(S.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}}}return seen.size===S.size;}
// 신화: 전설 도면 + 신화 재료 칸 (파츠마다 정한 m5 칸, 직접 못 만드는 재료)
function mythCells(rows,id){if(id&&PI[id]&&PI[id].m5)return PI[id].m5.map(m=>m.slice());const out=[];rows.forEach((r,i)=>[...r].forEach((ch,j)=>{if('CRTB'.includes(ch)&&((i*7+j*3)%3===0))out.push([i,j]);}));if(!out.length){const i=rows.findIndex(r=>/[^.]/.test(r));out.push([i,rows[i].search(/[^.]/)]);}return out;}
// 세트 궁극기: 앞 3파츠(몸통·총열·탄창 / 자루·헤드·코어)만 판정. 조준점·정령은 자유. 위력 = 세 파츠 중 가장 낮은 등급
const SETS=[{id:'storm',n:'강철 폭풍',parts:['lmg','barrel','shock'],ult:'gatling'},{id:'swarm',n:'벌떼',parts:['rifle','grenade','explo'],ult:'swarm'},
 {id:'ragnarok',n:'라그나로크',parts:['rifle','sniper','bolt'],ult:'railcannon'},{id:'frost',n:'만년설',parts:['staff','field','ice'],ult:'frost'},
 {id:'hell',n:'겁화',parts:['scepter','proj','fire'],ult:'meteor'},{id:'thunder',n:'뇌신',parts:['staff','chain','bolt'],ult:'thunder'}];
const ULT_POW=[0,.3,.45,.6,.8,1];
// 조각 뽑기 (6장): 확률표 · 10연뽑 18 · 천장 꽝 3연속
const GACHA=[{k:1,p:.15,n:'꽝'},{k:2,p:.30,n:'2칸'},{k:3,p:.30,n:'3칸'},{k:4,p:.20,n:'4칸'},{k:5,p:.04,n:'희귀 5칸'},{k:4,p:.01,n:'전설 황금 4칸',gold:1}];
// 합체 특성 (색 = 재료). Lv당 효과
const TRAIT={iron:{n:'견고',d:'탄창·마나 +15%',k:.15},steel:{n:'관통',d:'관통 +1',k:1},copper:{n:'연사',d:'공격 속도 +10%',k:.1},mana:{n:'빙결',d:'적 둔화 +12%',k:.12},
 rune:{n:'번개',d:'연쇄 번개 +1회',k:1},wtree:{n:'덩굴',d:'속박 +0.4초',k:.4},gold:{n:'황금',d:'모든 피해 +5%',k:.05},
 stone:{n:'견고',d:'구조물 HP +15%',k:.15},wood:{n:'결속',d:'수리 비용 −10%',k:.1},alloy:{n:'마도',d:'피해 +4%',k:.04}};
// 시작 도면 (가정): 화기 4파츠 · 마법 3파츠 빈 도면 + 기존 건물 4종. 추정: 가늠쇠를 화기 시작 도면에 추가
const START_PARTS=['pistol','barrel','ap','iron','wand','proj','fire'];
const START_ITEMS=[{id:'smg',g:1,stage:'part'},{id:'shotgun',g:1,stage:'part'},{id:'staff',g:1,stage:'part'},{id:'ice',g:1,stage:'part'}];
Object.assign(D,{GRADE,SIZE,SLOTN,SLOTM,SLOTS,PARTS:P,PI,GUN_DEF,HEAT,DEG,REC,PAIRS,rowsFor,connected,mythCells,SETS,ULT_POW,GACHA,TRAIT,START_PARTS,START_ITEMS});
D.slotName=(line,slot)=>(line==='magic'?SLOTM:SLOTN)[slot];
D.MAT.myth=D.MAT.myth||{n:'신화 재료',hp:60,res:[.8,.8,.8],p:['#6a1a4a','#a82a6a','#e8509a','#ffb0e0'],special:1};
D.MAT.gold=D.MAT.gold||{n:'황금',hp:40,res:[1,1,1],p:['#7a5a1e','#b08024','#e0b040','#fff0a0'],special:1};
// 카드 추가 (11장): 행운의 손
if(!D.CARDS.find(c=>c.id==='luck'))D.CARDS.push({id:'luck',n:'행운의 손',d:'뽑기 3칸 이상 확률 +5%p',r:1,t:'common',max:3});
// 등장 방향 (10장): 1~4 → 1, 5~11 → 2, 12~ → 3
D.dirCount=w=>w<=4?1:w<=11?2:3;})();
/* v2 카드 · 메타 해금 (11·13장) — 비용은 가정 */
(function(){const D=window.D,C=id=>D.CARDS.find(c=>c.id===id);
D.CARDS=D.CARDS.filter(c=>c.id!=='tidy');Object.assign(C('supply'),{d:'완성 파츠 도면 1장 (등급은 웨이브 따라)'});Object.assign(C('legbp'),{d:'전설 빈 파츠 도면 (이번 판 무제한)'});Object.assign(C('magitech'),{d:'마도포 완성 도면 · 총·마법 파츠 섞어 조립 가능'});
Object.assign(C('bench'),{d:'작업대 트레이 +1'});
const B=(id,c)=>({id:'bp_'+id,n:'빈 도면: '+(D.PI[id]?D.PI[id].n:D.BPI[id].n),cost:c,bp:id+'@1'});
D.META=[{id:'startmat',n:'시작 재료 +50%',cost:60,max:3},{id:'corehp',n:'코어 HP +15%',cost:80,max:3},{id:'reroll',n:'카드 리롤 +1',cost:100,max:2},
 {id:'hold',n:'작업대 홀드 +1',cost:160},{id:'tray',n:'작업대 트레이 +1',cost:180},{id:'custom',n:'커스텀 건물 도면 (슬롯 3)',cost:300},
 B('smg',100),B('staff',100),B('shotgun',120),B('ice',110),B('incend',110),B('grenade',150),B('sniper',160),B('beam',140),B('field',160),B('chain',160),
 B('explo',140),B('shock',140),B('bolt',150),B('summonc',180),B('rifle',200),B('scepter',240),B('lmg',260),
 // 추정: 조준점·정령 해금 비용 (같은 등급대 파츠와 비슷하게)
 B('dot',110),B('laser',130),B('scope',170),B('sp_fire',120),B('sp_ice',120),B('sp_bolt',150),B('sp_summon',180),
 B('hwall',90),B('trap',90),B('cannon',150),B('barrier',150),B('summon',200),B('railtur',260)];})();
