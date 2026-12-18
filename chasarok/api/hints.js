// 받은 귀띔(내가 받은 힌트) 기록. 토큰의 주인 것만 쓰고 읽는다.
// POST {spot, level, how, coin, scene} → {id, at} / GET → {items:[{id, at, spot, level, how, coin, scene}]}
// 힌트 문장은 저장하지 않는다(문구를 고쳐도 기록이 깨지지 않게). 화면이 data/guide.json 에서 찾아 보여 준다.
const L = require('./_lib');
const ID = /^[a-z0-9_]{1,40}$/, HOW = ['free', 'high', 'wise', 'flagged', 'paid', 'on', 'off'];   // on / off: 까막이가 '미니게임 쉽게'를 켜고 끈 기록 (spot: mg_easy)
module.exports = L.wrap(async function (req, res) {
  const me = L.verify(req);
  if (!me) return res.status(401).json({ error: '장부가 덮여 있습니다. 다시 펼쳐 주세요.' });
  if (req.method === 'POST') {
    const b = L.bodyOf(req);
    const rec = {
      username: me,
      spot: String(b.spot || ''), level: Number(b.level), how: String(b.how || 'free'),
      coin_paid: Math.max(0, Math.min(99, Number(b.coin) | 0)), scene: String(b.scene || '')
    };
    if (!ID.test(rec.spot) || ![1, 2].includes(rec.level) || !HOW.includes(rec.how) || (rec.scene && !ID.test(rec.scene)))
      return res.status(400).json({ error: '적을 수 없는 기록입니다.' });
    const r = await L.db('POST', L.T_HINTS, '', rec, 'return=representation');
    if (!r.ok) throw Object.assign(new Error('db'), { tag: 'db-http-' + r.status });
    return res.status(200).json({ id: r.data[0].id, at: r.data[0].at });
  }
  if (req.method === 'GET') {
    const r = await L.db('GET', L.T_HINTS, 'username=eq.' + encodeURIComponent(me) + '&order=at.desc&limit=100&select=id,at,spot,level,how,coin_paid,scene');
    if (!r.ok) throw Object.assign(new Error('db'), { tag: 'db-http-' + r.status });
    return res.status(200).json({ items: r.data.map(h => ({ id: h.id, at: h.at, spot: h.spot, level: h.level, how: h.how, coin: h.coin_paid, scene: h.scene })) });
  }
  res.status(405).json({ error: '허용되지 않은 방식' });
});
