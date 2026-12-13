// 앱을 고칠 때 VERSION 숫자를 올리면 설치된 앱도 새 버전으로 바뀝니다.
const VERSION = "v18";
const CACHE = "civics-" + VERSION;
const SHELL = ["./", "128/", "en/", "en/128/", "manifest.webmanifest", "en/manifest.webmanifest", "icon-us-192.png", "icon-us-512.png", "apple-touch-icon-us.png", "logo-seal.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("civics") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 페이지: 인터넷이 되면 항상 최신, 안 되면 저장된 것
  if (req.mode === "navigate") {
    const key = new URL(url.pathname.replace(/index\.html$/, ""), url.origin).href;
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return r; })
      .catch(() => caches.match(key).then(r => r || caches.match((url.pathname.includes("/en/") ? "en/" : "") + (url.pathname.includes("/128/") ? "128/" : "") || "./"))));
    return;
  }
  // 글꼴과 아이콘 등: 저장된 것 먼저, 뒤에서 새로 받아 둠
  if (url.origin === location.origin || url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
