// 까막이 장부 — 가입 · 로그인(선택)과 받은 귀띔(내가 받은 힌트) 서버 기록. 화면은 js/guide.js 가 그린다.
// 서버: api/ (Vercel). 서버가 없는 주소(깃허브 페이지 등)에서는 자동으로 '이 기기에만 적기'로 동작한다.
// 토큰은 게임 저장 파일(chasarok_save_v1)과 따로 둔다. 비밀번호는 이 파일 어디에도 남기지 않는다.
const KEY = 'chasarok_guide_v1';
let mem = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
let server = null;                     // null: 아직 모름, true / false
function keep() { try { localStorage.setItem(KEY, JSON.stringify({ token: mem.token || null, username: mem.username || null, choice: mem.choice || null })); } catch { /* 저장 불가 */ } }

async function call(path, { method = 'GET', body, ms = 8000 } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (mem.token) headers.Authorization = 'Bearer ' + mem.token;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  let r;
  try { r = await fetch('api/' + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: ctl.signal }); }
  catch { return { net: true }; }
  finally { clearTimeout(t); }
  if (!(r.headers.get('content-type') || '').includes('json')) return { net: true, status: r.status };   // api 가 없는 정적 주소
  let data = {}; try { data = await r.json(); } catch { /* 빈 응답 */ }
  if (r.status === 401 && mem.token && path !== 'login') { mem.token = null; mem.username = null; mem.expired = true; keep(); }
  return { ok: r.ok, status: r.status, data };
}

/** 서버가 있는지, 토큰이 아직 살아 있는지 확인한다(대화창을 열 때 한 번). */
export async function check() {
  if (server === false) return false;
  if (location.hostname.endsWith('github.io')) return (server = false);   // 깃허브 페이지는 정적이라 api 가 없다 (괜한 404 를 남기지 않게)
  if (server === true && !mem.token) return true;
  const r = await call('me');
  if (r.net) { server = server ?? false; return server; }
  server = true;
  if (mem.token && !r.data?.username) { mem.token = null; mem.username = null; mem.expired = true; keep(); }
  return true;
}
export const hasServer = () => server === true;
export const who = () => (mem.token && mem.username) || null;
export const choice = () => mem.choice || null;
export function setChoice(c) { mem.choice = c; keep(); }
export function takeExpired() { const e = !!mem.expired; mem.expired = false; return e; }

/** kind: 'signup' | 'login' */
export async function enter(kind, username, password) {
  const r = await call(kind, { method: 'POST', body: { username, password } });
  if (r.net) return { error: '장부가 있는 곳(서버)에 닿지 않습니다. 잠시 뒤 다시 해 주세요.' };
  if (!r.ok) return { error: r.data?.error || '장부를 펼치지 못했습니다.' };
  mem.token = r.data.token; mem.username = r.data.username; mem.choice = 'account'; keep();
  return { ok: true, username: r.data.username };
}
export function leave() { mem.token = null; mem.username = null; mem.choice = 'guest'; keep(); }

/** 받은 귀띔 한 건을 장부에 적는다. 로그인하지 않았으면 아무것도 하지 않는다. */
export async function record(e) {
  if (!who() || !hasServer()) return null;
  const r = await call('hints', { method: 'POST', body: e });
  return !!r.ok;
}
/** 내 장부의 받은 귀띔 목록(최근 100건). 로그인하지 않았으면 null */
export async function list() {
  if (!who()) return null;
  const r = await call('hints');
  if (!r.ok) return { error: r.data?.error || '장부를 읽지 못했습니다.' };
  return r.data.items || [];
}

/** 까막이에게 직접 묻기 (AI). 서버가 없거나 실패하면 { error } */
export async function askAi(q, chapter) {
  if (!hasServer()) return { error: 'no-server' };
  const r = await call('ask', { method: 'POST', body: { q, chapter }, ms: 13000 });   // 서버(api/ask.js)는 Gemini를 12초까지 기다린다. 화면이 먼저 포기하면 늦게 온 답을 버린다
  if (r.net || !r.ok) return { error: r.data?.error || 'fail' };
  return r.data;   // { a, ai, code? }
}
