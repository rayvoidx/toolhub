/* Public URLs are canonical; /services/ is an internal asset layout only. */
const SEC_HEADERS = {
  "strict-transport-security": "max-age=31536000",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(self)",
  "x-frame-options": "SAMEORIGIN",
};
const BLOCKED = /(^|\/)(SERVICE\.yaml|WIKI\.md|wrangler\.jsonc|\.assetsignore|\.gitignore|\.git(\/|$)|worker(\/|$))/;
/* origin e733b6a2 포팅(2026-11-05): 도구 HTML·manifest 는 icons/icon-192|512.png 와 og-image.png 를 참조하지만 PNG 아이콘은 12종, og 는 .jpg 만 존재.
   도구 자체 파일이 있으면 그대로, 404 일 때만 허브 루트 아이콘 / 같은 도구의 og-image.jpg 로 대체한다. */
const ICON_FALLBACK = /^\/[^/]+\/icons\/icon-(192|512)\.png$/;
const OG_FALLBACK = /^\/([^/]+)\/og-image\.png$/;
function assetFallback(pathname) {
  let m = pathname.match(ICON_FALLBACK);
  if (m) return `/icons/icon-${m[1]}.png`;
  m = pathname.match(OG_FALLBACK);
  if (m) return `/services/${m[1]}/og-image.jpg`;
  return null;
}
const SUNSET = { "hourly-to-salary": "hourly-to-salary-calc", "protein-calc": "protein-intake-calc", "binary-translator": "binary-text-conv" };
const CMP_ORIGIN = "https://fundingchoicesmessages.google.com";
const CONSENT_TAG = `<script async src="${CMP_ORIGIN}/i/pub-6324953789479730?ers=1"></script><script defer src="/js/publisher-privacy.js"></script>`;

function consentPolicy(meta) {
  const value = meta.getAttribute("content");
  if (!value) return;
  const updated = value.split(";").map((rule) => {
    const sources = rule.trim().split(/\s+/);
    if (["script-src", "frame-src", "connect-src"].includes(sources[0]) &&
        !sources.includes(CMP_ORIGIN)) return rule.trimEnd() + " " + CMP_ORIGIN;
    return rule;
  });
  meta.setAttribute("content", updated.join(";"));
}
/* Plain-http visits reach this Worker with an http:// request.url (Cloudflare passes the visitor's scheme through on a
   custom domain), so they are answered here with a 301 to https. The target is https:, which never redirects again;
   cf-visitor saying the visitor already used https also skips it, and wrangler dev on http://localhost is left alone. */
const LOCAL_DEV_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/;
function httpsRedirect(request, url) {
  if (url.protocol !== "http:" || LOCAL_DEV_HOST.test(url.hostname)) return null;
  if (/"scheme"\s*:\s*"https"/.test(request.headers.get("cf-visitor") || "")) return null;
  const target = new URL(url.href);
  target.protocol = "https:";
  target.port = "";
  return Response.redirect(target.href, 301);
}
function secure(res, request) {
  const h = new Headers(res.headers);
  for (const key in SEC_HEADERS) h.set(key, SEC_HEADERS[key]);
  const url = new URL(request.url);
  if (url.searchParams.has("q") || url.searchParams.has("view") || url.searchParams.has("category")) h.set("x-robots-tag", "noindex, follow");
  if (/\/sw\.js$/.test(url.pathname) || /text\/html/.test(h.get("content-type") || "") || url.pathname === "/manifest.webmanifest") h.set("cache-control", "no-cache");
  if (url.pathname === "/manifest.webmanifest") h.set("content-type", "application/manifest+json; charset=utf-8");
  const html = res.status === 200 && /text\/html/i.test(h.get("content-type") || "");
  if (html) {
    h.delete("etag");
    h.delete("content-length");
  }
  const response = new Response(request.method === "HEAD" ? null : res.body, { status: res.status, statusText: res.statusText, headers: h });
  if (html && request.method === "GET") {
    return new HTMLRewriter().on('meta[http-equiv="Content-Security-Policy"]', { element: consentPolicy }).on("head", {
      element(head) { head.append(CONSENT_TAG, { html: true }); },
    }).transform(response);
  }
  return response;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const toHttps = httpsRedirect(request, url);
    if (toHttps) return secure(toHttps, request);
    if (request.method !== "GET" && request.method !== "HEAD") return secure(new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } }), request);
    let decoded;
    try { decoded = decodeURIComponent(url.pathname); } catch { return secure(new Response("Bad Request", { status: 400 }), request); }
    if (BLOCKED.test(decoded)) return secure(new Response("Not Found", { status: 404 }), request);
    if (url.pathname === "/services" || url.pathname.startsWith("/services/")) {
      url.pathname = url.pathname.replace(/^\/services(?=\/|$)/, "") || "/";
      return secure(Response.redirect(url.href, 301), request);
    }
    const head = url.pathname.split("/")[1];
    // 자체 키만 — /constructor/·/toString·/__proto__/ 가 Object.prototype 값을 물어 엉뚱한 301 을 내던 결함
    if (Object.hasOwn(SUNSET, head)) {
      url.pathname = url.pathname.replace(`/${head}`, `/${SUNSET[head]}`);
      return secure(Response.redirect(url.href, 301), request);
    }
    const langPage = url.pathname.match(/^\/([^/]+)\/(ko|ja|es)\/?$/);
    if (langPage) {
      url.pathname = `/${langPage[1]}/`; url.searchParams.set("lang", langPage[2]);
      return secure(Response.redirect(url.href, 301), request);
    }
    // Root pages/assets first, then the tools in the internal services directory.
    for (const prefix of ["", "/services"]) {
      const assetURL = new URL(request.url); assetURL.pathname = prefix + url.pathname;
      const res = await env.ASSETS.fetch(new Request(assetURL, request));
      if (res.status >= 300 && res.status < 400 && res.headers.has("location")) {
        const location = new URL(res.headers.get("location"), url.origin);
        location.pathname = location.pathname.replace(/^\/services(?=\/)/, "");
        location.search = url.search;
        if (location.origin !== url.origin) return secure(new Response("Not Found", { status: 404 }), request);
        return secure(Response.redirect(location.href, 301), request);
      }
      if (res.status !== 404) return secure(res, request);
    }
    const fallbackPath = assetFallback(url.pathname);
    if (fallbackPath) {
      const fbURL = new URL(request.url); fbURL.pathname = fallbackPath;
      const fb = await env.ASSETS.fetch(new Request(fbURL, request));
      if (fb.status === 200) return secure(fb, request);
    }
    // No dead GitHub origin hop, and never return the homepage for a missing tool.
    const missingURL = new URL("/404", url.origin);
    const missing = await env.ASSETS.fetch(new Request(missingURL));
    return secure(new Response(missing.body, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } }), request);
  },
};
