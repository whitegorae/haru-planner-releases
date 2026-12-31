/* HaruPlanner 모바일 서비스 워커: 앱 화면 파일을 폰에 저장해 두고 빨리(오프라인에서도) 열어요.
 * 일정 데이터(Supabase)는 여기서 저장하지 않아요. 버전과 파일 목록은 빌드할 때 scripts/build-mobile.js 가 채워요. */
const CACHE = "haru-mobile-1.33.0-mybg8mw9";
const FILES = [
  "./",
  "attach.js",
  "backup.js",
  "calsync.js",
  "changelog.js",
  "cloud.js",
  "config.js",
  "connected.html",
  "devcal.js",
  "devmode.js",
  "fonts/Dahyun.ttf",
  "fonts/Euiyeon.ttf",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "lockdraw.js",
  "manifest.webmanifest",
  "mobile.css",
  "mobile.js",
  "notedoc.css",
  "notedoc.js",
  "notes-m.js",
  "photos.js",
  "privacy.html",
  "shared.js",
  "vendor/supabase.js",
  "weather-m.js",
  "work-m.js",
  "workpay.js"
];
const BUILD = CACHE.split('-').pop(); // 이 서비스 워커가 맡은 빌드 번호 (파일 주소의 ?v=…)
const LIVE = /(^|\/)(app-)?version\.json$/; // 새 버전 확인용 파일: 저장하지 않고 늘 서버에서

// 설치할 때는 브라우저 캐시(GitHub Pages 10분)를 건너뛰고 서버에서 직접 받아요
// → 새 버전 꼬리표에 예전 파일이 섞여 저장되는 일이 없어요
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('haru-mobile-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 우산 · 날씨 알림 (서버 weather-push 가 보내요). 아이폰은 알림을 받으면 꼭 화면에 띄워야 해서 내용이 이상해도 하나는 보여줘요
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json() || {}; } catch (_) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.title || 'HaruPlanner', {
    body: d.body || '눌러서 날씨를 확인해 주세요', tag: d.tag || 'weather', icon: 'icons/icon-192.png', data: { url: d.url || './?weather=today' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope);
  if (url.origin !== self.location.origin) return;
  // 아이폰은 가끔 주소를 무시하고 첫 화면만 열어요 → 무엇을 눌렀는지 적어 두면 앱이 열릴 때 읽어요 (weather-m.js)
  const date = url.searchParams.get('weather');
  const note = caches.open('haru-wx').then((c) => c.put('./wx-pending', new Response(JSON.stringify({ date, at: Date.now() })))).catch(() => {});
  e.waitUntil(note.then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true })).then(async (list) => {
    const c = list.find((x) => x.url.startsWith(self.registration.scope));
    if (!c) return self.clients.openWindow(url.href);
    await c.focus().catch(() => {});
    return c.postMessage({ type: 'weather' });
  }));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase 등은 그대로 인터넷으로
  if (LIVE.test(url.pathname)) return;
  // 화면(HTML)이 다른 빌드의 파일을 찾으면 (안드로이드 앱은 화면을 서버에서 바로 받아요) 저장본 대신 서버에서 받아요
  // → 새 화면에 예전 스크립트가 섞이지 않아요
  const v = url.searchParams.get('v');
  if (v && v !== BUILD) return;
  // 이 버전에 저장해 둔 파일은 그대로 써요 (한 버전의 파일끼리만 짝이 맞게).
  // 새 버전은 sw.js 가 바뀌면 통째로 새로 받아요. 저장해 둔 게 없는 파일만 인터넷에서 받아요.
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const key = req.mode === 'navigate' ? './' : req;
    const hit = await c.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req).catch(() => null);
    if (res && res.ok && res.type === 'basic' && req.mode !== 'navigate') c.put(key, res.clone());
    return res || new Response('오프라인이에요', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
