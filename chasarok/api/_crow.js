// 까막이의 자료 찾기 (AI 없음). 질문에 맞는 자료(data/lore.json)를 고르고, 자료 하나와 또렷이 맞으면 그 글로 바로 답한다.
// 부르는 곳: api/ask.js. 이름이 _ 로 시작해서 주소로는 열리지 않는다.
const LORE = require('../data/lore.json');

// 첫소리만 쓴 줄임말은 풀어 쓰고, 띄어쓰기 · 문장 부호 · ㅋㅋ · ㅠㅠ 는 뺀다
const SHORT = [[/ㅎㅇ/g, ' 하이 '], [/ㄱㅅ|ㄳ/g, ' 감사 '], [/ㅂㅇ|ㅃㅇ|ㅂㅂ/g, ' 바이 '], [/ㅁㄹ/g, ' 몰라 '], [/ㅈㅅ/g, ' 미안 '], [/ㅇㄷ/g, ' 어디 '], [/ㅇㄸㅋ/g, ' 어떻게 ']];
const plain = s => SHORT.reduce((t, [a, b]) => t.replace(a, b), String(s || '').normalize('NFC').toLowerCase());
// 자주 틀리는 말과 비슷한 말은 하나로 모은다 (질문과 열쇠말에 똑같이 쓴다)
const ALIAS = [[/머야|모야|머임|뭐얌|뭐임|뭐고$/g, '뭐야'], [/머해|모해/g, '뭐해'], [/먼데|머지$/g, '뭔데'], [/어떠케|어떻케|어터케|어케|어떻해/g, '어떻게'], [/안되/g, '안돼'], [/되요/g, '돼요'], [/잇어/g, '있어'], [/오라줄|오랏쥴|오랐줄|오랏즐/g, '오랏줄'], [/적[페폐배][지치찌]|적패[치찌]/g, '적패지'], [/까망이|까먹이|깜막이|까막히/g, '까막이'], [/과[양앙][셍썡샌생셩]이/g, '과양생이'],
  [/까막아(?=.)|(?<=.)까막아$/g, ''],   // 부르는 말은 뺀다('까막아 지금 뭐 해?')
  [/스킬/g, '기술'], [/스[탯텟]|스테이터스|스테이트/g, '능력치'], [/세이브/g, '저장'], [/핸드폰|스마트폰|휴대전화|모바일/g, '휴대폰'], [/(?<!휴대|아이)폰(?!트)/g, '휴대폰'], [/피씨|피시|pc|데스크탑|데스크톱|노트북|컴터/g, '컴퓨터'], [/bgm|브금|배경음(?!악)/g, '배경음악'], [/노래/g, '음악'], [/염라데왕|염라왕|염라(?!대왕|전|국|마)/g, '염라대왕'], [/미니겜|미겜/g, '미니게임'], [/겜/g, '게임'], [/제작자/g, '만든사람']];
const norm = s => ALIAS.reduce((t, [a, b]) => t.replace(a, b), plain(s).replace(/[^0-9a-z가-힣]/g, ''));

// ---------- 열쇠말 ----------
// 'A&B' = 모두 들어 있을 때. '!B' = B 가 없을 때만. '@이름' = 비슷한 말 묶음. '~식' = 정규식. 맨 앞의 '?' = 약한 열쇠말(다른 자료가 안 맞을 때만 이긴다).
// '뭐' 는 '뭐 사 · 뭐 찍어' 처럼 고르는 말일 때만 맞는다('뭐야' 는 뜻을 묻는 말). 한 글자 이름은 NOT 의 낱말 속에 있으면 맞은 것으로 치지 않는다('종' 이 '종류' 에 걸리지 않게).
const GROUP = {
  이김: /이겨(?!서)|이기(?!면)|이길|이긴|이김|깨(?!면|끗|달)|깰|잡아|잡는|잡을|잡지|잡기|잡나|물리|공략|쓰러(?!지면)|클리어|통과|못이[기겨길]|자꾸져|계속져|자꾸죽|계속죽|어려워|어렵|힘들|약점|상대(?!가)|무찌르|처치|죽여|죽이|너무세|너무쎄|너무강|너무아|안죽|못깨|팁|요령|빡[세센쎄]|세서|쎄서|필승/,
  방법: /어떻게(?!돼|되|생|이기|이겨|깨|잡)|하는법|하는방법|방법|규칙|어떡|어케|하는거|치는법|던지는법/,
  요령: /자꾸져|계속져|맨날져|자꾸죽|계속죽|요령|팁|비법|공략|잘하|잘할|대성공|어려|어렵|힘들|못하겠|안돼|안되|자꾸|계속|실패|틀려|틀리|이기(?!면)|이겨|깨(?!면|끗|달)|확률|쉽게|못깨|빡[세센쎄]|못맞추|안맞|필승|너무빨|너무빠/,
  하는법: /어떻게(?!돼|되|생)|하는법|방법|어떡|어케|조작|규칙|하는거|모르겠|요령|팁|공략|비법|잘하|잘할|성공|깨(?!면|끗|달)|통과|못하겠|어려|힘들|대성공|실패|안돼|안되|뭐해|뭐하(?!는거야|는곳|는데)|뭘해|뭘하|뭐를해|해야/,
  얻기: /얻|구해|구하|구할|어디서나|어디서사|어디서받|배워|배우|배울|획득|습득|언제나와|받아|받는|받으|받을|생기|열려|열리|못받/,
  모으기: /모으|모아|모을|벌어|벌기|벌지|벌려|벌수|버는|버나|많이/,
  부족: /부족|모자라|모자란|모자|없어|없는|없으|떨어졌|다썼|다쓰/,
  올리기: /올리|올려|올라|올릴|높이|높여|키우|키워|늘리|늘려|강화|업그레이드|렙업|레벨업/,
  고르기: /추천|먼저|뭐(?!야|얌|예요|에요|지|냐|니|임|인|였|래|라|든|가있|있|가달|가다|하는|고$|$)|뭘|무엇을|어떤(?!사람|신|곳|이야기|뜻|의미|존재|인물|분|애|놈|일|데|느낌|내용|게임|원리|기술이|관계|책|굿|직업)|무슨(?!뜻|의미|일|말|직업|이야기|신|내용|효과|동물|소리|관계|사건|게임|굿|책|색|기술이)|어느(?!나라)|제일좋|가장좋|좋은거|좋은게|골라|고르(?!는거|는건|는이유)|고를/,
  개수: /몇|개수|갯수|횟수|전부|총|다해서/,
  효과: /효과|뭐가좋|좋아지|써먹|어디에써|어디써|어디쓰|어디에쓰|언제써|언제쓰|쓸모|효능|쓰는법|쓰임|어떻게써|어떻게쓰|혜택|이득|장점|뭐해줘/,
  어디: /어디|어딨|위치|장소|어느곳|있는곳/
};
const NOT = {
  뭐: /뭐(야|얌|예요|에요|지|냐|니|임|인|였|래|라|든|가있|있|가달|가다|하는(거|곳|데|건))|뭐$/,
  종: /종(류|료|이|일|교|합|결|종|목)|최종|일종|시종/, 초: /초(보|기|가집|가지|록|반|대|등|능|면|급|창|공)|최초|애초|당초/, 줄: /[려해켜쳐러와어아여가보르래]줄|줄(래|게|까|어|여|거|일|인|임|수|테)/,
  실: /실(패|수|제|행|력|은|망|시|화|존|록)|확실|사실|현실|진실|교실|성실|튼실/, 향: /향(상|후)|방향|영향|고향|취향|성향|본향/, 적: /적(패|힌|혀|어|용|응|당|절|은|을수|게|지|합)|목적|기적|단적|수적|적적|장적|부적|적극/,
  돈: /돈데|사돈/, 피: /피(해|하|곤|시|드|아|씨|할)|스피|커피/, 못: /못(하|해|가|봤|봐|찾|이기|이겨|깨|잡|넘|먹|쓰|알|나|들|사|받|갈|할|한|참|지|된|돼|되|올|외|읽|열|이|써|얻)|잘못|연못/,
  목: /목(표|적|록|숨|소|검|탁|요|자|줄)|제목|항목|과목|주목|골목|길목/, 말: /말(해|하|고|투|씀|이야|아|로|풍|대|했|할|한|하는|머)|정말|결말|거짓말|양말|주말|종말|옛말|제주말|말테/, 길: /길(어|이가|게|다|잡|목|드)|갈길|뒷길/,
  집: /집(중|안|어|단)|모집|편집|수집|뒤집/, 문: /문(제|의|전|구|자|서|장|신|양|득|도령|화|지방)|질문|때문|소문|전문|주문|방문|논문|지문|심문/, 신: /신(화|과|기|청|발|호|경|나|선|규|뢰|분|기)|자신|확신|당신|대신|귀신|미신|갱신|문전신|조왕신|병신|정신/,
  혼: /혼(자|나|내|란|잣)|결혼|이혼/, 재: /재(미|밌|시|도|촬|판|료|능|산|밋)|현재|존재|부재/, 꽃: /불꽃|눈꽃/, 뼈: /뼈저/, 템: /아이템|시스템|템플/, 딜: /딜(레|러)/, 푼: /오푼|푼다|슬푼/, 낙: /낙(타|서|인|관|엽|시|방)/, 떡: /떡(볶|밥|국|상)|철떡|어떡|헐떡/, 굿: /굿(즈|모|밤|엔|노)|베리굿/
};
// 한 글자 틀려도 봐주는 것은 이름뿐이다. '는 뭐야' 같은 말토막까지 봐주면 엉뚱한 자료가 걸린다
const LOOSE = s => s.length >= 3 && !/뭐|누구|어디|어떻|언제|얼마|[는게면지]|하|해|안|돼|되|이야/.test(s);
const part = p => { if (p[0] === '!') return { no: true, ...part(p.slice(1)) }; if (p[0] === '@') return { re: GROUP[p.slice(1)] }; if (p[0] === '~') return { re: new RegExp(p.slice(1)), word: true }; const s = norm(p); return { s, not: NOT[s], word: true, loose: LOOSE(s) }; };
const ITEMS = LORE.items.map(it => ({ ...it, ks: it.keys.map(k => ({ weak: k[0] === '?', ps: k.replace(/^\?/, '').split('&').map(part) })) }));
for (const it of ITEMS) for (const k of it.ks) for (const p of k.ps) if (!p.re && !p.s) throw new Error('빈 열쇠말: ' + it.id);

// 한 글자만 틀린 낱말도 알아본다(적페지 → 적패지). 세 글자부터, 받침이 틀렸거나 헷갈리기 쉬운 소리(ㄱㅋㄲ · ㅐㅔ …)만 봐준다
const SAME = (a, b, groups) => a === b || groups.some(g => g.includes(a) && g.includes(b));
const HEAD = [[0, 1, 15], [3, 4, 16], [7, 8, 17], [9, 10], [12, 13, 14], [2, 5]];   // ㄱㄲㅋ ㄷㄸㅌ ㅂㅃㅍ ㅅㅆ ㅈㅉㅊ ㄴㄹ
const MID = [[1, 3, 5, 7], [10, 11, 15], [0, 2], [4, 6], [8, 12], [13, 17], [18, 19, 20], [16, 20], [8, 13], [0, 4], [13, 18], [0, 9]];   // ㅐㅒㅔㅖ ㅙㅚㅞ ㅏㅑ ㅓㅕ ㅗㅛ ㅜㅠ ㅡㅢㅣ ㅟㅣ ㅗㅜ ㅏㅓ ㅜㅡ ㅏㅘ
const TAIL = [[1, 2, 3, 9, 24], [4, 5, 6, 21], [7, 19, 20, 22, 23, 25, 27], [8, 11, 12, 13, 14, 15], [10, 16], [17, 18, 26]];   // 받침: ㄱ끼리 ㄴㅇ끼리 ㄷㅅㅈ끼리 …. 받침을 빠뜨린 것은 늘 봐준다
function near(a, b) {
  const x = a.charCodeAt(0) - 0xac00, y = b.charCodeAt(0) - 0xac00;
  if (x < 0 || y < 0 || x > 11171 || y > 11171) return false;
  const h = [Math.floor(x / 588), Math.floor(y / 588)], m = [Math.floor(x % 588 / 28), Math.floor(y % 588 / 28)];
  const t = [x % 28, y % 28];
  return (h[0] === h[1]) + (m[0] === m[1]) + (t[0] === t[1]) >= 2 && SAME(...h, HEAD) && SAME(...m, MID) && (!t[0] || !t[1] || SAME(...t, TAIL));
}
function fuzzy(q, s) {
  for (let i = 0; i + s.length <= q.length; i++) {
    let bad = 0;
    for (let j = 0; j < s.length && bad < 2; j++) if (q[i + j] !== s[j]) bad += near(q[i + j], s[j]) ? 1 : 2;
    if (bad < 2) return i;
  }
  return -1;
}
/** 한 글자 이름이 제 뜻으로 쓰인 자리. 다른 낱말의 한 조각이면 건너뛴다 */
function alone(q, p) {
  if (!p.not) return q.indexOf(p.s);
  const cut = q.replace(new RegExp(p.not.source, 'g'), m => '\0'.repeat(m.length));
  return cut.indexOf(p.s);
}

/** 자료 하나와 질문이 얼마나 맞는지: { score, spans } · 안 맞으면 null. loose 면 한 글자 틀린 낱말도 받는다.
 *  cut 이 있으면 q 는 '앞 물음\n지금 물음'(cut = 줄바꿈 자리): 이름은 앞에서, 물음말은 뒤에서 찾고 양쪽에 다 걸린 열쇠말만 쳐준다 */
function fit(it, q, loose, cut) {
  let best = null;
  for (const k of it.ks) {
    let score = 0, n = 0; const spans = [];
    for (const p of k.ps) {
      let m = p.re ? p.re.exec(q) : null; const one = !p.re && p.s.length === 1;
      let i = p.re ? (m ? m.index : -1) : one ? alone(q, p) : q.indexOf(p.s);
      if (p.no) { if (i >= 0) { score = -1; break; } continue; }
      if (cut && m && m.index < cut) { const m2 = p.re.exec(q.slice(cut + 1)); if (m2) { m = m2; i = m2.index + cut + 1; } }
      let len = p.re ? (m ? m[0].length : 0) : p.s.length, pts = p.re ? 1.5 : one ? (p.not ? 1.5 : 1) : len;
      if (i < 0 && loose && p.loose) { i = fuzzy(q, p.s); pts -= 1; }
      if (i < 0) { score = -1; break; }
      score += pts; n++; spans.push([i, i + len, p.word]);
    }
    if (score < 0 || (cut && !(spans.some(([a, , w]) => w && a < cut) && spans.some(([a]) => a > cut)))) continue;
    score += 2 * (n - 1); if (k.weak) score = Math.min(score * 0.45, 1.9);
    const left = cut ? leftover(q.slice(cut + 1), spans.filter(x => x[0] > cut).map(([x, y]) => [x - cut - 1, y - cut - 1])) : 0;   // 이어 묻기는 지금 물음을 더 많이 풀어 주는 열쇠말이 먼저
    if (!best || left < best.left || (left === best.left && score > best.score)) best = { score, spans, left };
  }
  return best;
}

// ---------- 남은 말: 맞은 낱말과 물음말 · 조사를 빼고 몇 글자가 남는가 (적게 남을수록 또렷한 질문) ----------
const STOP = ['알려주세요', '가르쳐주세요', '설명해주세요', '말해주세요', '알려줄래', '가르쳐줘', '설명해줘', '말해줘', '알려줘', '알려주', '설명좀', '설명', '궁금해', '궁금한데', '궁금', '하는거예요', '하는건가요', '하는거야', '하는건가', '하는거', '하는건', '하는데', '하는법', '하는', '하려면', '하려고', '하고싶', '싶은데', '싶어', '무엇인가요', '무엇인지', '무엇', '뭐하는', '뭐예요', '뭐에요', '뭔가요', '뭐인지', '뭔지', '뭐야', '뭔데', '뭐지', '뭐임', '뭐니', '뭐냐', '뭐가', '뭐', '뭘', '뭔', '무슨', '어떤사람', '무슨뜻', '무슨의미', '무슨말', '뜻', '의미', '사람', '어떤', '어떻게', '어떡해', '어케', '언제', '어디', '누구', '누가', '몇', '얼마나', '인가요', '입니까', '인가', '이에요', '예요', '에요', '이야', '이냐', '이란', '이라는', '라는', '이라고', '라고', '한테', '에게', '에서', '으로', '부터', '까지', '처럼', '이랑', '있어요', '있나요', '있어', '있나', '있니', '있는', '있음', '없어요', '없어', '없나', '없니', '되나요', '되는거', '되는', '되나', '되지', '돼요', '돼', '되', '해요', '해야', '해줘', '하지', '하면', '하나', '하나요', '하니', '할까', '할수', '할', '해', '했', '하고', '하', '대해서', '대해', '관해', '까막아', '까막이', '강림님', '제발', '혹시', '근데', '그럼', '그러면', '그리고', '진짜', '정말', '너무', '자꾸', '계속', '지금', '여기', '저기', '이거', '이건', '이게', '그거', '그건', '그게', '저거', '건가요', '건가', '거야', '거지', '거임', '거', '게', '건', '것', '때', '면', '수', '좀', '요', '은', '는', '이', '가', '을', '를', '의', '에', '로', '도', '만', '랑', '와', '과', '야', '나요', '나', '냐', '니', '까', '지', '임', '음', '줘', '봐', '고'];
function leftover(q, spans) {
  const cut = [...q]; for (const [a, b] of spans) for (let i = a; i < b; i++) cut[i] = ' ';
  return cut.join('').split(/\s+/).filter(Boolean).map(s => { for (let n = 0; s && n < 6; n++) { const w = STOP.find(x => s.startsWith(x)) || STOP.find(x => s.endsWith(x)); if (!w) break; s = s.startsWith(w) ? s.slice(w.length) : s.slice(0, -w.length); } return s; }).join('').length;
}

// ---------- 두 글자 조각이 얼마나 겹치는가 (열쇠말이 없는 질문에도 가까운 자료를 고른다) ----------
const grams = s => { const n = norm(s), o = new Set(); for (let i = 0; i + 1 < n.length; i++) o.add(n.slice(i, i + 2)); return o; };
const DF = new Map();
for (const it of ITEMS) { it.g = grams(it.name + ' ' + it.keys.join(' ') + ' ' + it.text); it.gn = grams(it.name + ' ' + it.keys.join(' ')); for (const g of it.g) DF.set(g, (DF.get(g) || 0) + 1); }
function overlap(it, qg) { let s = 0; for (const g of qg) if (it.g.has(g)) s += Math.log(ITEMS.length / DF.get(g)) * (it.gn.has(g) ? 1 : 0.5); return s; }

// ---------- 볼 수 있는 자료 ----------
/** st: { ch: 장 번호(0~5), side: 0|1|2, done: 결말을 봤는지 } */
const open = (it, st) => (st.done || it.from <= st.ch) && (!it.side || it.side === st.side) && (!it.after || st.done);

/** 질문에 맞는 자료 찾기. best: 가장 맞는 자료, clear: 그 글로 바로 답해도 되는가, left: 자료로 풀리지 않은 글자 수, list: AI에게 보낼 자료, locked: 아직 이른 자료가 가장 잘 맞음 */
function find(question, st, limit = 10) {
  const q = norm(question), qg = grams(question);
  let fits = ITEMS.map(it => fit(it, q));
  if (!fits.some(f => f && f.score >= 2)) fits = ITEMS.map(it => fit(it, q, true));   // 또렷이 맞는 것이 없을 때만 틀린 글자를 봐준다
  const rows = [];
  ITEMS.forEach((it, i) => {
    const f = fits[i], o = overlap(it, qg);
    if (!f && o < 2.5) return;
    rows.push({ it, score: f ? f.score : 0, spans: f ? f.spans : [], total: (f ? f.score * 2 : 0) + o, ok: open(it, st) });
  });
  // 같은 점수면: 지금 하는 외전 · 결말 뒤 자료처럼 '때가 맞는' 자료 → 겹침이 큰 자료 순서
  const tier = r => (r.it.side || 0) + (r.it.after ? 1 : 0), rank = (a, b) => b.score - a.score || tier(b) - tier(a) || b.total - a.total;
  const can = rows.filter(r => r.ok).sort(rank), not = rows.filter(r => !r.ok && !r.it.after).sort(rank);
  const best = can[0] && can[0].score > 0 ? can[0] : null;
  let clear = false, left = 99;
  if (best) {
    const rival = can.slice(1).find(r => tier(r) >= tier(best)), gap = best.score - (rival ? rival.score : 0); left = leftover(q, best.spans);
    // 다른 자료의 이름이 질문의 남은 자리에 또 있으면 두 가지를 한꺼번에 물은 것이다 → 바로 답하지 않는다
    const other = rows.some(r => r !== best && r.score >= 2 && r.spans.some(([a, b, w]) => w && b - a >= 2 && !best.spans.some(([c, d]) => a < d && c < b)));
    clear = best.score >= 1.5 && left <= (best.score >= 6 ? 2 : 1) && !other && (gap > 0 || best.total - rival.total > 1.5);
  }
  const locked = !!(not[0] && not[0].score >= 2 && not[0].score > (best ? best.score : 0) && leftover(q, not[0].spans) <= 2) ? not[0].it : null;
  return { best: best && best.it, score: best ? best.score : 0, clear, left, locked, list: can.sort((a, b) => b.total - a.total).slice(0, limit).map(r => r.it) };
}

/** 이어 묻기('적패지가 뭐야?' → '어디서 얻어?'): 앞 물음의 이름과 지금 물음의 말이 함께 맞는 자료. 없으면 null */
function join(prev, question, st) {
  const a = norm(prev), b = norm(question), n = a.length, rows = [];
  if (!a || !b) return null;
  for (const it of ITEMS) {
    const f = it.after && !st.done ? null : fit(it, a + '\n' + b, false, n);
    if (f) rows.push({ it, ...f, ok: open(it, st) });
  }
  const r = rows.sort((x, y) => x.left - y.left || y.score - x.score || y.ok - x.ok)[0];
  return r ? { best: r.ok ? r.it : null, locked: r.ok ? null : r.it, score: r.score, left: r.left, clear: r.ok && r.left <= (r.score >= 6 ? 2 : 1) } : null;
}

// ---------- 글 다듬기: 기기에 맞는 조작 · 지금 상태 ----------
/** v: { 장, 난이도, 힘, 지혜, 정성, 인덕, 수련, 엽전, 행동력, 단서 } 가운데 아는 것만 */
function render(text, { touch, v = {} } = {}) {
  return text
    .replace(/\{([^{};]*);([^{};]*)\}/g, (_, pc, ph) => touch ? ph : pc)
    .replace(/\s*\[\[(.*?)\]\]/g, (_, t) => { let all = true; const s = t.replace(/%([^%]+)%/g, (m, k) => { if (v[k] === undefined || v[k] === null || v[k] === '') all = false; return v[k]; }); return all ? ' ' + s : ''; })
    .trim();
}

// ---------- 지금 뭐 해야 해? ----------
const NOW = LORE.now || {}, byId = new Map(ITEMS.map(i => [i.id, i]));
const NOW_WORD = /지금은|지금|이제|여기서|여긴|여기|이거|이걸|이건|이게|이판|이곳|현재|다음에|다음엔|다음은|다음|뭐부터|뭘|뭐를|뭐|무엇을|무엇|어떻게|어떡하지|어떡해|어떡|어케|어디로|어디를|어디부터|어디|어느쪽|어느|해야돼|해야해|해야되|해야함|해야하|해야|하면돼|하면되|하면|할까|하지|하는거야|하는거|하라는거|하는|해$|할|가야돼|가야해|가야하|가야되|가야|가면돼|가면|갈까|가지|가$|고르면|고를까|고르지|골라야|골라|고르|선택|눌러야|눌러|누르면|누르|이겨|이기는|이기지|이길|잡아|잡지|잡는|깨야|깨$|깨는|깨지|막혔어|막혔|막혀|막힘|막막|모르겠어|모르겠|몰라|도와줘|도와주|도와|도움|살려줘|살려|힌트|길잡이|알려줘|알려|가르쳐|좀|추천|진행|안돼|안되|못|넘어가|돼|되|요|야|나|지|는|은|을|를|이|가|서|줘|건|거|게|니|냐|까|함|임|어|아/g;
/** 0: 아님 · 2: 물음말만 있는 '지금 뭐 해?' · 1: 한 글자가 남는 애매한 말(또렷이 맞는 자료가 없을 때만 쓴다) */
const isNow = question => {
  const q = norm(question); if (!/지금|이제|여기|이거|이걸|이건|이판|다음|뭐|뭘|무엇|어디|어떻게|어떡|어케|막혔|막혀|막힘|막막|모르겠|몰라|도와|도움|살려|힌트|진행|추천/.test(q)) return 0;
  const rest = q.replace(NOW_WORD, ''); return !rest ? 2 : rest.length === 1 && !'종윷떡초줄꽃실향'.includes(rest) ? 1 : 0;
};
const nowOf = s => NOW[s.scene] || NOW['type:' + s.type] || NOW[['외전 2', '외전', '옛이야기', '회고', '서', '1장', '2장', '3장', '4장', '결'].find(k => String(s.chapter || '').startsWith(k))] || '';
/** s: { scene, type, chapter } → 지금 할 일 글(자료 id 로 이어진 것은 그 자료의 글) */
const nowText = s => { const t = nowOf(s); return t[0] === '=' ? byId.get(t.slice(1)).text : t; };
/** 지금 하는 것의 이름('윷놀이 하는 법' · '대질 심문 하는 법'). '실패하면?' 처럼 이름 없이 물으면 이 이름에 붙여 찾는다 */
const nowName = s => { const t = nowOf(s); return t[0] === '=' ? byId.get(t.slice(1)).name : ''; };

module.exports = { find, join, render, isNow, nowText, nowName, norm, byId, ITEMS };
