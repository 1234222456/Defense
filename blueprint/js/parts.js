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
 {id:'wand',n:'완드',line:'magic',slot:'body',st:{hand:1,dmg:30,rps:2,mana:8},model:'wand',model5:'starwand',m5:[[4,6],[4,7]],g:[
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
/* ---------- 재료 개편 (2026-12-09): 총 계열 = 실제 군용 재료, 마법 최상급 = 별핵, 마도합금 = 총·마법 둘 다 키워야 열림 ----------
   등급(MTIER) 0 기본 · 1 중급 · 2 상급 · 3 최상급(뽑기 없음, 그리기로만). 칸마다 넣을 수 있는 재료는 D.REQ 가 정함 */
(function(){const D=window.D,M=D.MAT;
Object.assign(M.copper,{n:'황동',p:['#6a4a14','#8e6a1e','#b8902e','#e0c060']});
Object.assign(M.steel,{n:'크로몰리강',p:['#2e3640','#46525e','#66747e','#9aa8b2']});
M.titan={n:'티타늄',p:['#3e4a56','#56677a','#7890a4','#b8cee0'],tree:'gun',hp:80,res:[.7,.8,.6]};
M.tung={n:'텅스텐',p:['#1a1c20','#2a2d33','#3e434c','#767e8a'],tree:'gun',hp:110,res:[.6,.7,.5]};
M.du={n:'열화우라늄',p:['#161a12','#262e1e','#3e4a2c','#a8c860'],tree:'gun',hp:120,res:[.5,.6,.4]};
M.oak={n:'참나무',p:['#3e2412','#5c3a1c','#7e5428','#a8763c'],tree:'magic',hp:30,res:[1,1.8,1.1]};
M.starw={n:'별나무',p:['#181638','#2a285a','#48468c','#f4e8a0'],tree:'magic',hp:45,res:[.9,1.5,1]};
Object.assign(M.wtree,{p:['#1e4a1a','#2e7028','#4ea43a','#c8f07a']});
M.star={n:'별핵',p:['#140a30','#2e1a66','#6a4ad8','#fff2b8'],tree:'magic',hp:90,res:[.7,.7,.7]};
const MTIER={wood:0,stone:0,iron:0,copper:1,steel:1,mana:1,rune:1,oak:1,titan:2,tung:2,starw:2,du:3,star:3,wtree:3,alloy:3};
// 뽑기: 등급마다 가격·조각 크기가 다름 (재료 1개당 기대 칸 ≈ 0.7~0.8, 그리기 1칸보다 살짝 손해 → 도박)
const GTIER=[{n:'기본',c1:3,c10:28,k:[3,4]},{n:'중급',c1:2,c10:18,k:[2,3]},{n:'상급',c1:1,c10:9,k:[1,2]}];
const SYMN={A:'장갑',U:'열화우라늄 칸',S:'별핵 칸',W:'세계수 칸','#':'몸체·막대',G:'손잡이',C:'기관부',B:'총열',T:'탄두',L:'광학부',R:'룬',myth:'신화 칸'};
/* 칸 규칙: 등급이 오를수록 그 계열 상징 재료가 필수. 마도합금은 신화 칸 빼고 어디든 (만능 상급) */
function REQ(bp,sym,myth){if(!bp)return null;if(bp.kind==='struct'){const L=bp.req&&bp.req[sym];return L?(['U','S','W'].includes(sym)?L:L.concat('alloy')):null;}const g=bp.g||1,gun=bp.line==='gun';let L;
  if(myth)return [gun?'du':bp.slot==='body'?'wtree':'star'];
  if(gun){if(sym==='C')L=g<=2?['iron','steel']:g===3?['steel']:['titan'];
    else if(sym==='B')L=g<=2?['iron','steel']:g===3?['steel']:['steel','tung'];
    else if(sym==='T')L=g<=2?['copper','iron']:g===3?['copper']:['tung'];
    else if(sym==='L')L=g<=3?['iron','copper','steel','titan']:['titan','steel'];
    else L=['wood','stone','iron','copper','steel','titan'];}
  else{/* 마법: 막대(자루)는 나무 계열만 — 나무 → 참나무 → 별나무 → 세계수(신화 칸) / 룬·코어는 마정석 → 룬석 → 별핵(신화 칸) */
    if(sym==='C')L=['mana'];
    else if(sym==='R')L=g<=2?['mana','rune']:g===3?['rune']:['rune','starw'];
    else if(sym==='G')L=g<=2?['wood','oak']:g===3?['oak']:['starw'];
    else L=g<=2?['wood','oak']:g===3?['oak']:['oak','starw'];}
  return L.concat('alloy');}
Object.assign(D.TRAIT,{oak:{n:'단단',d:'마나 +10%',k:.1},starw:{n:'별빛',d:'적 둔화 +8%',k:.08},titan:{n:'경량',d:'공격 속도 +6%',k:.06},tung:{n:'철갑',d:'관통 +1',k:1},du:{n:'열화',d:'모든 피해 +6%',k:.06},star:{n:'성광',d:'모든 피해 +6%',k:.06}});
Object.assign(D.START_INV,{oak:0,starw:0,titan:0,tung:0,du:0,star:0});
D.TREE_MATS={gun:['copper','steel','titan','tung','du'],magic:['oak','mana','rune','wtree','starw','star']};
Object.assign(D,{MTIER,GTIER,SYMN,REQ});})();

/* ---------- 방어시설 확장 (2026-12-09): 계열·단계별 18종. req = 칸 기호별 필수 재료 (없는 기호는 나무·돌·철 자유)
   place: turret = 2×2 받침 + 모델, trap = 바닥 함정(trapK: 0 가시 · 1 철조망 · 2 가시덩굴 · 3 클레이모어), wall = 벽 */
(function(){const D=window.D;
const NEW=[
 {id:'wire',n:'철조망',g:1,tree:'gun',place:'trap',trapK:1,rows:['B.B.B','.B.B.','B.B.B'],req:{B:['iron','steel']},d:'밟으면 느려지고 조금씩 피해'},
 {id:'mgnest',n:'기관총좌',g:2,tree:'gun',place:'turret',tur:'mg',rows:['..BBB','.CBBB','###..','#.#..'],req:{B:['iron','steel'],C:['iron','steel']},d:'빠른 연사 · 단일 대상'},
 {id:'mortar',n:'박격포',g:3,tree:'gun',place:'turret',tur:'mortar',rows:['..B..','.BBB.','.TCT.','#####'],req:{B:['steel'],C:['steel'],T:['copper']},d:'벽 너머로 쏘는 광역 곡사'},
 {id:'claymore',n:'클레이모어',g:3,tree:'gun',place:'trap',trapK:3,rows:['TTT','.C.'],req:{T:['copper'],C:['iron','steel']},d:'밟으면 터지는 1회용 지뢰'},
 {id:'sentry',n:'무인 포탑',g:4,tree:'gun',place:'turret',tur:'sentry',rows:['..BB','.CCB','####','#..#'],req:{B:['steel','tung'],C:['titan']},d:'자동 회전 고속 연사'},
 {id:'armor',n:'장갑벽',g:4,tree:'gun',place:'wall',rows:['AAAAA','AAAAA','AAAAA','AAAAA'],req:{A:['steel','titan']},d:'체력이 아주 높은 벽'},
 {id:'battery',n:'중포대',g:5,tree:'gun',place:'turret',tur:'battery',rows:['...BBBB','..CBBBB','#TCU#..','#####..','#.#.#..'],req:{B:['tung'],C:['titan'],T:['tung'],U:['du']},d:'느리지만 큰 철갑 포격'},
 {id:'vine',n:'가시덩굴',g:1,tree:'magic',place:'trap',trapK:2,rows:['#.#','###','#.#'],req:{'#':['wood','oak']},d:'밟으면 묶임'},
 {id:'firetower',n:'화염 탑',g:2,tree:'magic',place:'turret',tur:'firetower',rows:['.R.','RCR','###','.#.','.#.'],req:{R:['mana','rune'],C:['mana']},d:'불덩이 · 화상'},
 {id:'frost',n:'서리 결정',g:3,tree:'magic',place:'turret',tur:'frost',rows:['..R..','.RCR.','RRCRR','.###.'],req:{R:['rune','mana'],C:['mana']},d:'넓은 범위 둔화'},
 {id:'spire',n:'번개 첨탑',g:4,tree:'magic',place:'turret',tur:'spire',rows:['..R..','.RCR.','..R..','.R#R.','..#..','.###.'],req:{R:['rune','starw'],C:['mana'],'#':['oak','starw','stone']},d:'여러 적에게 연쇄 번개'},
 {id:'meteor',n:'유성 제단',g:5,tree:'magic',place:'turret',tur:'meteor',rows:['.R.R.','RRSRR','.#C#.','RRSRR','.R.R.'],req:{R:['starw','rune'],C:['mana'],S:['star']},d:'주기적으로 별을 떨어뜨림'},
 {id:'sapling',n:'세계수 묘목',g:5,tree:'magic',place:'turret',tur:'sapling',rows:['.WWW.','WWRWW','..#..','..#..','.###.'],req:{W:['wtree'],R:['starw'],'#':['oak','starw']},d:'주변 벽 재생 + 덩굴 속박'},
 {id:'watch',n:'망루',g:1,tree:'common',place:'turret',tur:'watch',rows:['#.#','###','#.#','###'],d:'주변 6m 방어시설 사거리 +20%'},
 {id:'skycannon',n:'천공포',g:5,tree:'hybrid',place:'turret',tur:'sky',rows:['..RBR..','.RBBBR.','..CUC..','.#SCS#.','#######'],req:{C:['alloy'],B:['tung','alloy'],R:['starw','rune'],U:['du'],S:['star']},d:'하늘에서 내리꽂는 마력 포격'}];
for(const b of NEW){b.kind='struct';b.cells=[];b.rows.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch!=='.')b.cells.push([r,c,ch]);}));b.N=b.cells.length;D.BP.push(b);D.BPI[b.id]=b;}
Object.assign(D.BPI.cannon,{req:{B:['steel'],C:['iron','steel']},d:'포물선 포탄 · 폭발'});
Object.assign(D.BPI.barrier,{req:{R:['mana','rune'],C:['mana']},d:'주변 둔화 + 벽 회복'});
Object.assign(D.BPI.summon,{req:{R:['rune'],C:['mana']},d:'골렘 소환'});
Object.assign(D.BPI.railtur,{req:{C:['alloy'],B:['steel','tung'],R:['rune','starw']},d:'일직선 관통 광선'});
D.DEF_START=['wire','mgnest','cannon','vine','firetower','barrier','watch','trap'];// 1~2단계: 처음부터
D.DEF_DROP={gun:{3:['mortar','claymore'],4:['sentry','armor'],5:['battery']},magic:{3:['frost','summon'],4:['spire'],5:['meteor','sapling']},hybrid:{5:['skycannon']}};
})();
/* ---------- 파츠 개성 (2026-12-09): 파츠마다 장점 1 + 단점 1. k = 게임 코드(game.js applyPX·pxDmg·pxHit·pxKill)가 읽는 값 ---------- */
(function(){const D=window.D;
D.PX={
 pistol:{up:'탄창 마지막 3발 피해 +50%',dn:'열 용량 낮음 · 화력 무난',k:{lastBoost:.5}},
 smg:{up:'이동 중 연사 +15%',dn:'유효 사거리 −30%',k:{moveRps:.15,rngK:.7}},
 rifle:{up:'같은 적을 연속으로 맞히면 피해 +6%씩 (최대 +30%)',dn:'비조준 퍼짐 +30%',k:{focus:.06,focusMax:.3,hipK:1.3}},
 lmg:{up:'맞힌 적 20% 둔화 (제압 사격)',dn:'재장전 +50% · 이동 −20%',k:{suppress:.2,rlK:1.5}},
 barrel:{up:'헤드샷 피해 ×1.75 (기본 ×1.5)',dn:'특수 효과 없음',k:{headK:1.75}},
 shotgun:{up:'6m 안 적 0.25초 경직',dn:'헤드샷 추가 피해 없음',k:{stagger:6,noHead:1}},
 sniper:{up:'적을 꿰뚫을 때마다 피해 +20%',dn:'연사 −40% (볼트액션)',k:{pierceUp:.2,rpsK:.6}},
 grenade:{up:'폭발에 휘말린 적 0.5초 넘어짐',dn:'재장전 +30%',k:{knock:.5,rlK:1.3}},
 ap:{up:'정예·보스에게 피해 +25%',dn:'장탄 24발로 적음',k:{eliteK:.25}},
 incend:{up:'불붙은 적이 죽으면 주변 2m로 불이 번짐',dn:'즉발 피해 −15%',k:{burnSpread:2,dmgK:.85}},
 explo:{up:'폭발로 처치하면 그 자리에서 한 번 더 폭발',dn:'연사 느림 · 장전 김',k:{chainBoom:1}},
 shock:{up:'연쇄 번개 맞은 적 0.4초 감전 경직',dn:'피해 −10%',k:{zapStun:.4,dmgK:.9}},
 iron:{up:'5m 안 적에게 피해 +15%',dn:'유효 사거리 30m',k:{closeK:.15,closeR:5}},
 dot:{up:'멀리서 쏴도 피해가 덜 줄어듦 (감쇠 절반)',dn:'특화 효과 약함',k:{fallK:.5}},
 scope:{up:'1초 조준 유지 후 첫 발 피해 +40%',dn:'조준 중 이동 −40% · 비조준 부정확',k:{steady:.4,adsMove:.6}},
 laser:{up:'맞힌 적 표식 3초 (받는 피해 +10%)',dn:'유효 사거리 35m',k:{}},
 wand:{up:'마나 50% 이상일 때 연사 +20% · 강한 유도',dn:'사거리 0.7배',k:{manaRps:.2,rangeK:.7}},
 staff:{up:'3번째 시전마다 강화탄 (피해 ×2)',dn:'시전 직후 이동 −15%',k:{third:2,castSlow:.15}},
 scepter:{up:'처치하면 그 시전 마나 50% 돌려받음 · 관통',dn:'시전 느림 · 마나 많이 씀',k:{refund:.5}},
 proj:{up:'명중 시 작은 넉백',dn:'특수 효과 없음 (무난)',k:{kb:.8}},
 beam:{up:'같은 적에게 계속 쏘면 피해 최대 +60%',dn:'쏘는 동안 이동 −30%',k:{ramp:.6,castSlow:.3}},
 field:{up:'장판 위 적은 받는 피해 +15%',dn:'직접 맞히는 피해 없음',k:{vuln:.15}},
 chain:{up:'튕겨서 맞은 적에게도 원소 효과',dn:'첫 타 피해 −20%',k:{chainElem:1,dmgK:.8}},
 fire:{up:'화상 입은 적이 죽으면 작은 폭발',dn:'마나 소모 +10%',k:{burnBoom:1,manaK:1.1}},
 ice:{up:'얼어붙은 적은 받는 피해 +30% (산산조각)',dn:'피해 −15%',k:{shatter:.3,dmgK:.85}},
 bolt:{up:'번개 맞은 적 0.3초 경직',dn:'피해가 ±30% 들쭉날쭉',k:{zapStun:.3,varK:.3}},
 summonc:{up:'소환수 피해 +20%',dn:'피해 −20%',k:{sumK:.2,dmgK:.8}}};
for(const id in D.PX)if(D.PI[id]){D.PI[id].px=D.PX[id];if(!D.PI[id].f)D.PI[id].f=D.PX[id].up;}})();
/* ---------- 현실 고증 (2026-12-09): 연사·장탄·장전은 작동 방식이 정함. 총열이 작동 방식을 바꾸면(산탄·저격·유탄) 몸통보다 우선.
   참고: MP5 800발/분·30발, M249 725~850발/분·벨트 100/200발(지속 85발/분), 레밍턴 870 펌프 튜브 4~7+1발,
   리-엔필드 볼트액션 조준 사격 분당 20~30발, M32 회전식 유탄 6발(급속 초당 2~3발, 지속 분당 18~21발).
   게임 연사는 실제 순환 속도보다 낮춤 (열 시스템이 지속 사격 한계를 대신함) */
(function(){const D=window.D,PI=D.PI;
D.ACT={pistol:{n:'반자동',rps:4,mag:15,rl:1.6},smg:{n:'자동',rps:12,mag:30,rl:2},rifle:{n:'자동',rps:10,mag:30,rl:2.3},lmg:{n:'자동 · 벨트 급탄 · 거치 필요',rps:12,mag:100,rl:5.5,mount:1},
 shotgun:{n:'펌프 액션',rps:1.4,mag:7,shell:.45},sniper:{n:'볼트 액션',rps:.5,mag:5,rl:3.2},grenade:{n:'회전식 6연발',rps:1.5,mag:6,shell:.55}};
// 한 발 위력도 작동 방식에 맞춤: 산탄 한 알 8→18 (00벅샷 9알급), 저격 48→150, 유탄 40→90 (40mm 고폭)
PI.shotgun.a.dmg=18;PI.sniper.a.dmg=150;PI.grenade.a.dmg=90;
const X=D.PX;
X.pistol.dn='반자동 초당 4발 · 15발';
X.lmg={up:'맞힌 적 20% 둔화 (제압 사격) · 거치하면 반동 −50%',dn:'거치(앉기·벽에 걸치기) 안 하면 퍼짐 ×2.5·반동 ×1.8 · 벨트 교체 5.5초',k:{suppress:.2}};
X.shotgun.dn='펌프 액션 초당 1.4발 · 7발 · 한 발씩 장전 · 헤드샷 추가 없음';
X.sniper={up:'한 발 150 · 적을 꿰뚫을 때마다 피해 +20%',dn:'볼트 액션 2초에 1발 · 5발',k:{pierceUp:.2}};
X.grenade={up:'40mm 고폭 · 폭발에 휘말린 적 0.5초 넘어짐',dn:'회전식 6발 · 한 발씩 장전 (느림)',k:{knock:.5}};
X.ap={up:'정예·보스에게 피해 +25% · 방패 무시',dn:'일반 적은 과관통으로 피해 −10%',k:{eliteK:.25,softK:.9}};
X.explo={up:'폭발로 처치하면 그 자리에서 한 번 더 폭발',dn:'탄이 무거워 반동 +30%',k:{chainBoom:1,recK:1.3}};
for(const id in X)if(PI[id])PI[id].px=X[id];})();
/* 몸통·총열 궁합 (현실 고증): 권총·기관단총·기관총은 자기 총열만, 소총 기관부만 산탄·저격·유탄 총열을 받음 */
(function(){const D=window.D;D.COMPAT={pistol:['barrel'],smg:['barrel'],lmg:['barrel'],rifle:['barrel','shotgun','sniper','grenade']};
const st=D.PAIRS.find(p=>p.id==='storm');if(st)st.b='rifle';})();
