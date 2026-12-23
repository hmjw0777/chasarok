// 서버 함수를 직접 부르는 시험대. AI 는 흉내 낸다
process.env.GEMINI_API_KEY ||= 'test-key';
const ask=require(__dirname+'/../chasarok/api/ask.js'), C=require(__dirname+'/../chasarok/api/_crow.js');
const sent=[]; let mode={a:'(AI 답)'};
global.fetch=async(u,o)=>{ const b=JSON.parse(o.body); sent.push(b); if(mode.throw){ const e=new Error('t'); e.name='TimeoutError'; throw e; }
 return { status:mode.status||200, ok:(mode.status||200)<400, text:async()=>'err', json:async()=>({candidates:mode.empty?[]:[{content:{parts:[{text:typeof mode.a==='function'?mode.a(b):mode.a}]}}]}) }; };
const CHN=['서 · 사령 강림','1장 · 과양 고을','2장 · 저승 가는 길','3장 · 염라대왕 행차','4장 · 돌아온 사령','결 · 몸과 혼'];
async function call(q,o={}){ ask._test.rest(0); mode=o.ai||{a:'(AI 답)'}; const n=sent.length; let out,code=200;
 const res={setHeader(){},status(c){code=c;return this;},json(x){out=x;return this;}};
 const {ai,ch=1,...rest}=o; await ask({method:'POST',headers:{},body:{q,chapter:CHN[ch],type:'story',scene:'',...rest}},res); return {...out,status:code,sent:sent.length>n,prompt:sent.length>n?sent.at(-1):null}; }
module.exports={call,C,ask,sent,CHN};
