// 莆仙戏脸谱涂色 · Service Worker
// 1. 不拦截 /Build/ 与 /StreamingAssets/，交给浏览器原生 HTTP 缓存与解压流水线。
// 2. 不做全量预缓存，仅缓存启动所需极小静态资源。
// 3. 缓存名绑定产品版本号，发版自动淘汰旧缓存。

const 缓存名 = "pxxlptsyx-v1.1";

const 预缓存清单 = [
    "TemplateData/style.css",
    "TemplateData/favicon.ico",
    "manifest.webmanifest"
];

self.addEventListener("install", function (e) {
    self.skipWaiting();
    e.waitUntil(
        caches.open(缓存名)
            .then(function (c) { return c.addAll(预缓存清单); })
            .catch(function () { })
    );
});

self.addEventListener("activate", function (e) {
    e.waitUntil((async function () {
        const 键名列表 = await caches.keys();
        await Promise.all(键名列表.map(function (k) {
            return k === 缓存名 ? null : caches.delete(k);
        }));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", function (e) {
    if (e.request.method !== "GET") return;

    const 地址 = new URL(e.request.url);
    if (地址.origin !== self.location.origin) return;

    if (地址.pathname.indexOf("/Build/") !== -1) return;
    if (地址.pathname.indexOf("/StreamingAssets/") !== -1) return;
    if (地址.pathname.endsWith("/") || 地址.pathname.endsWith(".html")) return;
    if (地址.pathname.endsWith("ServiceWorker.js")) return;

    e.respondWith((async function () {
        const 缓存 = await caches.open(缓存名);
        const 已有 = await 缓存.match(e.request);

        const 网络请求 = fetch(e.request).then(function (响应) {
            if (响应 && 响应.ok && 响应.type === "basic") {
                缓存.put(e.request, 响应.clone());
            }
            return 响应;
        }).catch(function () { return 已有; });

        return 已有 || 网络请求;
    })());
});
