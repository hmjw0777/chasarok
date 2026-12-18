// 장부에 이름 올리기(가입). POST {username, password} → {token, username}
const L = require('./_lib');
module.exports = L.wrap(async function (req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 됩니다.' });
  const b = L.bodyOf(req), u = L.normName(b.username), p = String(b.password || '');
  if (!L.NAME.test(u)) return res.status(400).json({ error: '이름은 한글 · 영문 소문자 · 숫자 2~12자로 해 주세요.' });
  if (p.length < 6 || p.length > 64) return res.status(400).json({ error: '비밀번호는 6자 이상으로 해 주세요.' });
  const salt = L.crypto.randomBytes(16).toString('hex');
  const r = await L.db('POST', L.T_USERS, '', { username: u, salt, hash: L.hashPw(p, salt) }, 'return=minimal');
  if (r.status === 409) return res.status(409).json({ error: '이미 장부에 있는 이름입니다.' });
  if (!r.ok) throw Object.assign(new Error('db'), { tag: 'db-http-' + r.status });
  res.status(200).json({ token: L.sign(u), username: u });
});
