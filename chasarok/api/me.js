// 지금 펼친 장부 이름. 로그인하지 않았거나 토큰이 지났으면 null
const L = require('./_lib');
module.exports = L.wrap(async function (req, res) { res.status(200).json({ username: L.verify(req) }); });
