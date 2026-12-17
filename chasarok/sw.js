// 늘 최신판으로: 같은 사이트의 파일은 받을 때마다 서버에 바뀌었는지 묻는다.
// (GitHub Pages 는 파일마다 10분 보관을 붙여 보내서, 배포 직후 예전 화면이 나올 수 있었다)
// 바뀌지 않았으면 서버가 짧게 '그대로'(304)만 답하므로 느려지지 않는다. 연결이 끊기면 브라우저가 가진 것을 쓴다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin || req.headers.has('range')) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).catch(() => fetch(req)));
});
