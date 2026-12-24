/* Accent Gym: работа без интернета.
   Страница: сначала сеть (чтобы обновления приходили сразу), без сети — сохранённая копия.
   Библиотеки, шрифты и готовые образцы: из сохранённого, а если нет — скачать и сохранить.
   Большие модели с huggingface.co приложение кладёт в своё хранилище само, сюда они не дублируются. */
const SHELL = 'ag-shell-v2', LIBS = 'ag-libs-v1', CLIPS = 'ag-clips-v1';
const SHELL_FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  const keep = [SHELL, LIBS, CLIPS];
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ag-') && !keep.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function networkFirst(req) {
  const c = await caches.open(SHELL);
  try { const r = await fetch(req); if (r.ok) c.put(req.mode === 'navigate' ? './' : req, r.clone()); return r; }
  catch (e) { return (await c.match(req, { ignoreSearch:true })) || (await c.match('./')) || Response.error(); }
}
async function cacheFirst(req, name) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {});
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (req.headers.has('range')) return;
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('/version.txt')) return;   // номер сборки всегда из сети, иначе вкладка не узнает об обновлении
    if (req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html')) return e.respondWith(networkFirst(req));
    if (u.pathname.includes('/clips/')) return e.respondWith(cacheFirst(req, CLIPS));
    return e.respondWith(cacheFirst(req, SHELL));
  }
  if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return e.respondWith(cacheFirst(req, LIBS));
});
