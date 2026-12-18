// 장부 펼치기(로그인). POST {username, password} → {token, username}. 연속 5번 틀리면 1분 잠금
const L = require('./_lib');
const NO = '이름이나 비밀번호가 맞지 않습니다.';
module.exports = L.wrap(async function (req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 됩니다.' });
  const b = L.bodyOf(req), u = L.normName(b.username), p = String(b.password || '');
  if (!L.NAME.test(u)) return res.status(401).json({ error: NO });
  const q = 'username=eq.' + encodeURIComponent(u);
  const r = await L.db('GET', L.T_USERS, q + '&select=*');
  if (!r.ok) throw Object.assign(new Error('db'), { tag: 'db-http-' + r.status });
  const rec = r.data && r.data[0];
  if (rec && rec.locked_until && new Date(rec.locked_until) > new Date()) return res.status(429).json({ error: '여러 번 틀려서 잠시 잠겼습니다. 1분 뒤 다시 해 주세요.' });
  const ok = rec && L.crypto.timingSafeEqual(Buffer.from(L.hashPw(p, rec.salt), 'hex'), Buffer.from(rec.hash, 'hex'));
  if (!ok) {
    if (rec) {
      const n = (rec.fail_count || 0) + 1;
      await L.db('PATCH', L.T_USERS, q, n >= 5 ? { fail_count: 0, locked_until: new Date(Date.now() + 60000).toISOString() } : { fail_count: n });
    }
    return res.status(401).json({ error: NO });
  }
  if (rec.fail_count) await L.db('PATCH', L.T_USERS, q, { fail_count: 0 });
  res.status(200).json({ token: L.sign(u), username: u });
});
