/* 달빛랩 · 서비스 워커 (홈 화면에 추가 / 앱처럼 열기)
   ─ 정책 ────────────────────────────────────────────────────────────────
   · HTML 문서: 네트워크 우선 — 새 배포가 바로 보이게. 실패하면 캐시, 그것도 없으면 안내 화면.
   · 앱 셸(index·css·js·아이콘·manifest): 설치할 때 미리 받아 두고, 이후에는 화면을 먼저 띄운 뒤
     뒤에서 조용히 최신 파일로 바꿔 둔다.
   · 다른 출처(CDN 폰트·스타일시트)는 가로채지 않는다.
   · VERSION 을 올리면 활성화될 때 예전 캐시를 지운다. */
const VERSION = "dalbitlab-v1";
const SHELL = VERSION + "-shell";
const ASSET = VERSION + "-asset";

const PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
];

const OFFLINE_HTML =
  '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>달빛랩 · 오프라인</title><style>' +
  "html,body{margin:0;height:100%}body{display:grid;place-items:center;text-align:center;padding:24px;" +
  "background:#F7F2EA;color:#2a2318;font:16px/1.7 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif}" +
  "h1{font-size:20px;margin:0 0 8px}p{margin:0 0 18px;color:#6b6152;font-size:14px}" +
  "button{font:inherit;font-size:14px;font-weight:700;padding:10px 18px;border-radius:999px;border:1px solid #d9cdb6;" +
  "background:#fff;color:#2a2318}code{font-size:12px;color:#9a8f7c}</style></head><body><div>" +
  "<h1>지금은 연결이 없어요</h1>" +
  "<p>저장해 둔 화면을 보여 드릴 수 없습니다.<br>인터넷이 연결되면 다시 열어 주세요.</p>" +
  "<button onclick='location.reload()'>다시 시도</button>" +
  "<p style='margin-top:22px'><code>달빛랩 · DALBIT LAB</code></p>" +
  "</div></body></html>";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await Promise.all(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => {})
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.indexOf(VERSION) !== 0).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

/* 네트워크 우선: 최신을 먼저 보여 주고, 연결이 없을 때만 캐시를 쓴다. */
async function networkFirst(request, cacheName, fallbacks) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (err) {
    let hit = await cache.match(request, { ignoreSearch: true });
    if (!hit && fallbacks) {
      for (const url of fallbacks) {
        hit = await cache.match(url);
        if (hit) break;
      }
    }
    return hit || null;
  }
}

/* 캐시 우선 + 뒤에서 갱신: 화면은 즉시, 파일은 다음 방문에 최신. */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET);
  const shell = await caches.open(SHELL);
  const cached = (await cache.match(request)) || (await shell.match(request));
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok && response.type === "basic") {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return; // CDN 등 외부 자원은 그대로 통과

  if (request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      (async () => {
        const hit = await networkFirst(request, SHELL, ["./index.html", "./"]);
        if (hit) return hit;
        return new Response(OFFLINE_HTML, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        });
      })()
    );
    return;
  }

  const current = url.origin === self.location.origin;
  if (!current) return;
  event.respondWith(staleWhileRevalidate(request));
});
