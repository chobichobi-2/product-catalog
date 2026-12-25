// 홈 화면에 설치했을 때 인터넷이 끊겨도 열리게 한다.
// 화면·데이터는 새 것을 먼저 받고(4초 안에 못 받으면 저장본), 사진·글꼴은 저장본을 먼저 쓰고 뒤에서 새로 받는다.
const CACHE = 'catalog';
const SHELL = ['./', 'css/fonts.css', 'css/style.css', 'css/print.css', 'js/app.js', 'js/install.js', 'js/home.js', 'js/views.js', 'js/filter.js', 'data/products.json'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })));
  // 제품 사진은 데이터에서 찾아 저장한다. 한 장이 실패해도 설치는 계속한다.
  const { products } = await (await cache.match('data/products.json')).json();
  const images = products.flatMap((p) => [p.photo, p.cutout, ...[...(p.drawings || []), ...(p.gallery || [])].map((x) => x.src)]);
  await Promise.allSettled([...new Set(images.filter(Boolean))].map((u) => cache.add(u)));
  self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const fresh = (async () => {
    const res = await fetch(request, { cache: 'no-cache' });
    if (res.ok) await (await caches.open(CACHE)).put(request, res.clone());
    return res;
  })();
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(request, { ignoreSearch: true });
    if (!saved) return fresh;
    if (/^(image|font)$/.test(request.destination)) return saved;
    const slow = new Promise((ok) => { setTimeout(ok, 4000, saved); });
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
