// 차사록 '까막이 장부'(가입 · 로그인 · 받은 귀띔 기록) 서버 함수 공통 도구. 이름이 _ 로 시작해서 주소로는 열리지 않는다.
// hmjw0777/jeju-oreum 의 api/_lib.js 를 그대로 옮기고, 표 이름만 chasarok_ 로 바꿨다(같은 Supabase 프로젝트를 써도 겹치지 않게).
// 환경 변수(Vercel > Settings > Environment Variables 에 작성자가 직접 넣는다. 코드 · 저장소에는 값을 쓰지 않는다):
//   SUPABASE_URL          예) https://abcd.supabase.co
//   SUPABASE_SERVICE_KEY  service_role 키 (서버 함수에서만 쓴다)
//   SESSION_SECRET        로그인 토큰 서명용 긴 무작위 문자열(16자 이상)
const crypto = require('crypto');

const T_USERS = 'chasarok_users', T_HINTS = 'chasarok_hints';
const NAME = /^[a-z0-9_가-힣]{2,12}$/;   // 장부 이름: 한글 · 영문 소문자 · 숫자 · _ 2~12자
function normName(s) { return String(s || '').normalize('NFC').trim().toLowerCase(); }

function tagged(tag) { const e = new Error(tag); e.tag = tag; return e; }   // tag 에는 비밀 값이 들어가지 않는다 (원인 분류만)
function env(name) { const v = process.env[name]; if (!v) throw tagged('env-missing:' + name); return v; }
function checkEnv() {   // 값을 알려 주지 않고 형식만 검사한다
  const url = env('SUPABASE_URL').trim(), key = env('SUPABASE_SERVICE_KEY').trim();
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) throw tagged('SUPABASE_URL-format');
  if (!/^[A-Za-z0-9._\-]{20,}$/.test(key)) throw tagged('SUPABASE_SERVICE_KEY-format');
  if (env('SESSION_SECRET').length < 16) throw tagged('SESSION_SECRET-short');
}
async function db(method, table, query, body, prefer) {
  checkEnv();
  const key = env('SUPABASE_SERVICE_KEY').trim();
  let r;
  try {
    r = await fetch(env('SUPABASE_URL').trim().replace(/\/+$/, '') + '/rest/v1/' + table + (query ? '?' + query : ''), {
      method,
      headers: Object.assign({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (e) { if (e.tag) throw e; throw tagged('db-unreachable'); }
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  return { ok: r.ok, status: r.status, data };
}

// 비밀번호는 되돌릴 수 없는 scrypt 해시 + 사람마다 다른 salt 로만 저장한다
function hashPw(pw, salt) { return crypto.scryptSync(pw, salt, 32).toString('hex'); }
function b64(s) { return Buffer.from(s).toString('base64url'); }
// 서버에 저장하지 않는 서명 토큰: 내용.서명 (7일)
function sign(username) {
  const p = b64(JSON.stringify({ u: username, e: Date.now() + 7 * 864e5 }));
  return p + '.' + crypto.createHmac('sha256', env('SESSION_SECRET')).update(p).digest('base64url');
}
function verify(req) {
  const m = /^Bearer ([\w-]+\.[\w-]+)$/.exec(req.headers.authorization || '');
  if (!m) return null;
  const parts = m[1].split('.');
  const good = crypto.createHmac('sha256', env('SESSION_SECRET')).update(parts[0]).digest('base64url');
  const a = Buffer.from(parts[1]), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const p = JSON.parse(Buffer.from(parts[0], 'base64url').toString()); return p.e > Date.now() ? p.u : null; } catch (e) { return null; }
}
function bodyOf(req) { const b = req.body; if (b && typeof b === 'object') return b; try { return JSON.parse(b || '{}'); } catch (e) { return {}; } }
function wrap(fn) {
  return async function (req, res) {
    res.setHeader('Cache-Control', 'no-store');
    try { await fn(req, res); }
    catch (e) { console.error(e); res.status(500).json({ error: '장부가 있는 곳(서버)에 닿지 않습니다.', code: e.tag || 'internal' }); }   // 자세한 원인은 Vercel 로그에만
  };
}
module.exports = { db, hashPw, sign, verify, bodyOf, wrap, crypto, NAME, normName, T_USERS, T_HINTS };
