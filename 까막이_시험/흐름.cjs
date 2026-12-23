const {call,C,ask,sent}=require('./서버흉내.cjs'); let bad=0,n=0; const V=process.argv.includes('-v');
const T=(name,ok,...a)=>{ n++; if(!ok) bad++; if(!ok||V) console.log(ok?'○':'✗',name,...a); };
const S={str:5,wis:6,sin:5,karma:1,tier:'mid',xp:4,coin:5,ap:2,clues:3,level:'normal'};
(async()=>{ let r;
// 지금 뭐 해
for(const [q,o,re] of [['지금 뭐 해야 돼?',{scene:'ch1_hub',type:'hub',ch:1,s:S},/행동력은 2 남았어/],['어디로 가야 해?',{scene:'ch1_hub',type:'hub',ch:1,s:S},/지도에서/],['뭐 해야 해',{scene:'prep_01',type:'prep',ch:0,s:S},/수련치는 4, 엽전은 5냥/],['이거 어떻게 해?',{scene:'mg_house',type:'minigame',ch:1},null],['여기서 뭐 골라야 해?',{scene:'ch2_iwon',ch:2},null],['도와줘',{scene:'battle_04',type:'battle',ch:3},/위엄/],['막혔어 도와줘',{scene:'trial_main',type:'trial',ch:4},null],['힌트 좀',{scene:'ch1_pond',ch:1},null],['모르겠어',{scene:'mg_yut',type:'minigame',ch:1},null],['다음에 뭐 해?',{scene:'ch2_wives',ch:2},/저승으로 가는 길/],['이제 뭐해',{scene:'old_02',ch:0},null],['뭐부터 해야 돼',{scene:'ext2_hub',type:'hub',ch:5},null]]){ r=await call(q,o); T('지금',(r.code==='now'||r.code==='data')&&!r.sent&&(!re||re.test(r.a)),q,o.scene,'→',r.code,r.a.slice(0,70)); }
r=await call('지금 뭐 해야 돼?',{scene:'ch1_hub',type:'hub',ch:1}); T('상태를 모르면 숫자 문장은 뺀다',!/%|\[\[/.test(r.a),r.a);
// 기기
r=await call('조작법 알려줘',{ch:0,touch:false}); const pc=r.a; r=await call('조작법 알려줘',{ch:0,touch:true}); T('기기별 조작',pc!==r.a&&!/[{}]/.test(pc+r.a),'PC:',pc,'/ 휴대폰:',r.a);
// 상태 값
r=await call('인덕이 뭐야',{ch:1,s:S}); T('인덕 값',/지금은 보통\(\+1\)이야/.test(r.a),r.a);
r=await call('난이도 어떻게 바꿔?',{ch:1,s:S}); T('난이도 값',/‘보통’/.test(r.a),r.a);
// 이른 자료
for(const [q,ch,code] of [['떡은 어디에 써?',1,'later'],['떡은 어디에 써?',2,'data'],['꽃감관이 누구야',1,'later'],['꽃감관이 누구야',2,'data'],['행차 어떻게 막아?',2,'later'],['행차 어떻게 막아?',3,'data'],['동방삭 둔갑 어떻게 풀어?',3,'later'],['심문 상대가 누구야?',2,'later']]){ r=await call(q,{ch}); T('이른 자료',r.code===code&&!r.sent,ch+'장',q,'→',r.code,r.a.slice(0,60)); }
r=await call('외전 2 무슨 이야기야',{ch:2}); T('외전 자료',!/동방삭/.test(r.a)||r.sent,r.code,r.a);
// 결말을 본 사람
r=await call('차사본풀이 결말이 뭐야',{ch:0}); T('결말 전: 원전 끝 말 안 함',!/영혼|몸은|혼을/.test(r.a),r.code,r.a);
r=await call('차사본풀이 줄거리 알려줘',{ch:0,done:true}); T('결말 뒤: 원전 끝까지',r.code==='data',r.a);
r=await call('범인이 누구였지?',{ch:0,done:true}); T('결말 뒤: 범인은 AI가 자료로',r.sent,r.code||'AI');
// 이어 묻기
const J=[['적패지가 뭐야?','…'],]; const H=(q,a='응, 그건 이래.')=>[[q,a]];
for(const [p,q,id] of [['적패지가 뭐야?','어디서 얻어?','redseal_get'],['윷놀이 어떻게 해?','이기는 법은?','mg_yut_tip'],['인덕이 뭐야?','어떻게 올려?','karma_up'],['종치기 어떻게 해?','팁 좀','mg_bell_tip'],['오랏줄 던지기가 뭐야','극의 되면?','rope_max'],['수련치가 뭐야?','그건 어떻게 모아?','xp_up'],['외전이 뭐야','얼마나 걸려?','ext_time'],['심문이 뭐야?','실패하면?','trial_fail'],['저승사자가 뭐야?','왜 검은 옷 입어?','saja_black'],['자청비가 누구야?','그럼 가믄장아기는?','samgong'],['회복 부적이 뭐야','얼마나 차?','heal']]){ r=await call(q,{ch:2,hist:H(p)}); const it=C.byId.get(id), ok=r.sent?JSON.stringify(r.prompt.systemInstruction).includes(it.name):r.a===C.render(it.text,{v:{}}); T('이어 묻기',ok,p,'→',q,'→',r.sent?'AI(자료 포함)':r.code,r.a.slice(0,50)); }
r=await call('더 알려줘',{ch:1,hist:H('소지가 뭐야?')}); T('더 알려줘: 앞 대화와 함께 AI로',r.sent&&r.prompt.contents.length===3&&JSON.stringify(r.prompt.systemInstruction).includes('소지'),r.a);
r=await call('더 알려줘',{ch:1,hist:H('소지가 뭐야?'),ai:{status:429}}); T('더 알려줘: AI가 막히면',!r.ai&&r.a.length>5,r.code,r.a);
// AI가 막혔을 때
const amb='주모 설득하는데 팁 있으면 좋겠는데 뭐가 좋으려나 모르겠네';
for(const [k,ai] of [['한도(429)',{status:429}],['서버 오류(500)',{status:503}],['시간 초과',{throw:1}],['빈 답',{empty:1}],['모른다고 함',{a:'그건 나도 본 적이 없어.'}]]){ r=await call(amb,{ch:1,ai}); T('AI 막힘 '+k,!r.ai&&r.ok&&r.a.length>20,r.code,r.a); r=await call('저 하늘의 별은 왜 빛나는 걸까',{ch:1,ai}); T('AI 막힘 · 자료도 없음 '+k,r.a.length>5,r.code||'AI',r.a); }
{ const k=process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY=''; r=await call(amb,{ch:1}); T('키 없음 · 자료 있음',r.ok&&!r.sent,r.code,r.a); r=await call('저 하늘의 별은 왜 빛나는 걸까',{ch:1}); T('키 없음 · 자료 없음',r.code==='ai-off',r.a); process.env.GEMINI_API_KEY=k; }
r=await call(amb,{ch:1,lite:true}); T('하루 한도 뒤: 자료로',!r.sent&&r.ok,r.code,r.a); r=await call('저 하늘의 별은 왜 빛나는 걸까',{ch:1,lite:true}); T('하루 한도 뒤: 자료 없음',!r.sent&&r.code==='limit',r.a);
// 429 뒤에는 잠깐 AI를 부르지 않는다
ask._test.rest(Date.now()+20000); { const b=sent.length; const res={setHeader(){},status(){return this;},json(x){r=x;return this;}}; await ask({method:'POST',headers:{},body:{q:amb,chapter:'1장 · 과양 고을'}},res); T('429 뒤 쉬기',sent.length===b&&r.ok,r.a); } ask._test.rest(0);
// 이상한 입력
for(const b of [{},{q:'가'},{q:'x'.repeat(5000)},{q:'안녕',hist:'x',s:7,chapter:{},scene:'../../etc',type:[1]},{q:'안녕',hist:[[1,2],[null,'a'],['q'.repeat(999),'a'.repeat(9999)]],s:{str:'9e99',karma:NaN,coin:-5}}]){ let code=200,o; const res={setHeader(){},status(c){code=c;return this;},json(x){o=x;return this;}}; await ask({method:'POST',headers:{},body:b},res); T('이상한 입력',code<500,code,JSON.stringify(o).slice(0,80)); }
r=await call('강림이랑 원님은 친해?',{ch:1,scene:'ch1_hub',type:'hub',s:S,hist:H('원님이 누구야?')}); if(V) console.log('--- 지시문\n'+r.prompt.systemInstruction.parts[0].text+'\n('+r.prompt.systemInstruction.parts[0].text.length+'자)');
console.log('시험',n,'· 어긋남',bad);
})();
