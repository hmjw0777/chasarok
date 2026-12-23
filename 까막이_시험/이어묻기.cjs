// 이어 묻기: 대화 여러 줄. 줄마다 기대하는 자료 id (AI 면 '자료 안에 있어야 함', '-' 는 AI 로만 가면 됨)
const {call,C}=require('./서버흉내.cjs'); let bad=0,n=0,ai=0; const V=process.argv.includes('-v');
const T=[
[1,'소지가 뭐야?=soji','누가 올렸어?=soji,bigwife,p_house','그 사람은 어디 있어?=-'],
[2,'적패지가 뭐야?=jeokpae,redseal','어디서 얻어?=redseal_get','언제 써?=redseal','극의 되면?=redseal_max','그건 어떻게 올려?=redseal_max'],
[1,'오랏줄이 뭐야?=rope,orarope','그럼 그거 극의는?=rope_max'],
[1,'윷놀이 어떻게 해?=mg_yut','자꾸 져=mg_yut_tip','건너뛰어도 돼?=mg_skip,mg_yut'],
[1,'부적은 어디서 사?=market,charm','얼마야?=charm,market,heal,ward','회복 부적은 얼마나 차?=heal'],
[1,'인덕이 뭐야?=karma','어떻게 올려?=karma_up','높으면 뭐가 좋아?=karma_high','떨어지면?=karma_low'],
[1,'행동력이 뭐야?=ap','다 쓰면 어떻게 돼?=ap_empty'],
[2,'자청비가 누구야?=segyeong','문도령은?=segyeong','그럼 가믄장아기는?=samgong','설문대할망은 누구야?=seolmundae'],
[2,'저승사자가 뭐야?=saja','왜 검은 옷이야?=saja_black','차사랑 달라?=saja,chasa,chasa_job'],
[3,'염라대왕 어떻게 이겨?=boss_yeomra','포박이 안 차=boss_capture','위엄은 뭐야?=boss_gauge,boss_break,boss_yeomra','2페이즈는 어떻게 해?=yeomra_p2'],
[[4,'trial_main','trial'],'심문 어떻게 해?=trial','향이 뭐야?=trial_incense','실패하면 어떻게 돼?=trial_fail','힌트는 어떻게 봐?=trial_hint'],
[0,'저장 어떻게 해?=save','이어서 하려면?=save,save_where','처음부터 다시 하려면?=restart'],
[1,'외전이 뭐야?=ext_open','언제 열려?=ext_open','얼마나 걸려?=ext_time'],
[1,'종치기 어떻게 해?=mg_bell','팁 좀=mg_bell_tip'],
[2,'서천꽃밭이 뭐야?=seocheon,s_flower','거기 누가 살아?=flowerkeeper,seocheon,igong'],
[1,'적패지가 뭐야?=jeokpae,redseal','저장은 어떻게 해?=save','소지가 뭐야?=soji'],
[1,'오랏줄 던지기가 뭐야?=rope','부적은 어디서 사?=market','떡볶이 좋아해?=-'],
[2,'떡은 어디에 써?=cakes','몇 개야?=cakes'],
[1,'왈패 어떻게 이겨?=e_thug','설득은 어떻게 해?=persuade,persuade_up','방어는 언제 해?=defend'],
[[4,'trial_main','trial'],'실패하면 어떻게 돼?=trial_fail','몇 번 틀려도 돼?=trial_incense','힌트 어떻게 써?=trial_hint'],
[[1,'mg_yut','minigame'],'실패하면 어떻게 돼?=mg_fail,mg_yut,mg_yut_tip','건너뛸 수 있어?=mg_skip','요령 좀=mg_yut_tip'],
[[3,'battle_04','battle'],'약점이 뭐야?=boss_yeomra,yeomra_pattern','설득은 돼?=yeomra_talk,persuade','지면 어떻게 돼?=lose','포박은 뭐야?=boss_gauge,boss_capture'],
[[1,'battle_01','battle'],'설득 돼?=e_thug,persuade,persuade_up','도망칠 수 있어?=escape','얘네 약점 뭐야?=e_thug'],
[[1,'ch1_tavern','story'],'주모한테 뭐라고 해야 돼?=p_tavern','인덕 깎여?=karma_low,p_tavern,karma_up,karma'],
[1,'까막이 너는 누구야?=kkamagi','몇 살이야?=self_age','심심해=self_bored'],
];
(async()=>{ for(const [c0,...qs] of T){ const [ch,sc,ty]=[].concat(c0), hist=[]; for(const line of qs){ const [q,want]=line.split('='); n++; const r=await call(q,{ch,hist:hist.slice(-4),scene:sc||'',type:ty||'story'}); const ids=(want||'').split(',');
  let ok,how; if(r.sent){ ai++; const sys=r.prompt.systemInstruction.parts[0].text; ok=want==='-'||ids.some(i=>C.byId.get(i)&&sys.includes('- '+C.byId.get(i).name+':')); how='AI'; } else { const hit=C.ITEMS.find(i=>r.a===C.render(i.text,{v:{}})); ok=hit&&ids.includes(hit.id); how=r.code+':'+(hit?hit.id:r.a.slice(0,40)); }
  if(!ok) bad++; if(!ok||V) console.log(ok?'○':'✗',ch+'장',q,'→',how); hist.push([q,r.a]); } }
 console.log('대화 줄',n,'· 어긋남',bad,'· AI로 감',ai); })();
