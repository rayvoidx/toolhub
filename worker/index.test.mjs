// Run: node --test worker/
// worker/ is excluded from deployed assets (.assetsignore) and blocked by the worker itself.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Capture Cloudflare's streaming rewrite handlers in Node. The live Worker uses HTMLRewriter.
let handlers;
globalThis.HTMLRewriter = class {
  constructor() { handlers = new Map(); }
  on(selector, handler) { handlers.set(selector, handler); return this; }
  transform(response) { return response; }
};

const src = await readFile(new URL("./index.js", import.meta.url), "utf8");
const worker = (await import("data:text/javascript," + encodeURIComponent(src))).default;

const ORIGIN = "https://tool-hub.me";
const PAGES = new Set(["/services/protein-intake-calc/", "/404"]);
// Binary assets as committed: hub root icons, per-tool og-image.jpg, and PNG icons only for a few tools (age-calc).
const FILES = new Set([
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/services/a1c-calc/og-image.jpg",
  "/services/age-calc/icons/icon-192.png",
]);
const env = {
  ASSETS: {
    async fetch(req) {
      const { pathname } = new URL(req.url);
      if (FILES.has(pathname)) return new Response(pathname, { status: 200 });
      return PAGES.has(pathname)
        ? new Response("<!doctype html>ok", { status: 200, headers: { "content-type": "text/html" } })
        : new Response("missing", { status: 404 });
    },
  },
};
const get = (path) => worker.fetch(new Request(ORIGIN + path), env);

test("Object.prototype keys are not treated as sunset slugs", async () => {
  for (const path of ["/constructor/", "/toString", "/__proto__/x", "/hasOwnProperty/", "/valueOf"]) {
    const res = await get(path);
    assert.equal(res.status, 404, `${path} should be 404, got ${res.status} -> ${res.headers.get("location")}`);
    assert.equal(res.headers.get("location"), null);
  }
});

test("real sunset slugs still 301 with subpath and query preserved", async () => {
  const res = await get("/protein-calc/sub?x=1");
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), `${ORIGIN}/protein-intake-calc/sub?x=1`);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
});

test("missing per-tool PNG icons fall back to the hub icons", async () => {
  for (const size of ["192", "512"]) {
    const res = await get(`/a1c-calc/icons/icon-${size}.png`);
    assert.equal(res.status, 200, `icon-${size} should not 404`);
    assert.equal(await res.text(), `/icons/icon-${size}.png`);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  }
});

test("a tool's own PNG icon wins over the hub fallback", async () => {
  const res = await get("/age-calc/icons/icon-192.png");
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "/services/age-calc/icons/icon-192.png");
});

test("og-image.png falls back to the same tool's og-image.jpg", async () => {
  const res = await get("/a1c-calc/og-image.png");
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "/services/a1c-calc/og-image.jpg");
});

test("fallback never invents assets: unknown tool or other files still 404", async () => {
  for (const path of ["/no-such-tool/og-image.png", "/a1c-calc/icons/icon-64.png", "/a1c-calc/icons/other.png"]) {
    const res = await get(path);
    assert.equal(res.status, 404, `${path} should stay 404`);
  }
});

test("plain-http visits get a 301 to the same https URL, and the https target does not redirect again", async () => {
  for (const path of ["/protein-intake-calc/", "/protein-intake-calc/?lang=ko&x=1", "/", "/services/protein-intake-calc/"]) {
    for (const method of ["GET", "HEAD"]) {
      const res = await worker.fetch(new Request("http://tool-hub.me" + path, { method }), env);
      assert.equal(res.status, 301, `${method} http ${path}`);
      const location = res.headers.get("location");
      assert.equal(location, ORIGIN + path, `${method} http ${path} keeps path and query`);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      const next = await worker.fetch(new Request(location, { method }), env);
      assert.ok(!(next.headers.get("location") || "").startsWith("http:"), `${location} must not send the visitor back to http`);
    }
  }
  const served = await get("/protein-intake-calc/?lang=ko&x=1");
  assert.equal(served.status, 200);
  assert.equal(served.headers.get("location"), null);
});

test("http on a non-default port goes to the standard https port", async () => {
  const res = await worker.fetch(new Request("http://tool-hub.me:8080/bmi-calc/?a=1"), env);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), `${ORIGIN}/bmi-calc/?a=1`);
});

test("no http->https redirect when Cloudflare says the visitor already used https, or on local wrangler dev", async () => {
  const proxied = await worker.fetch(new Request("http://tool-hub.me/protein-intake-calc/", { headers: { "cf-visitor": '{"scheme":"https"}' } }), env);
  assert.equal(proxied.status, 200);
  for (const host of ["localhost:8787", "127.0.0.1:8787", "[::1]:8787"]) {
    const res = await worker.fetch(new Request(`http://${host}/protein-intake-calc/`), env);
    assert.equal(res.status, 200, host);
    assert.equal(res.headers.get("location"), null, host);
  }
});

test("surviving tool is served, not redirected", async () => {
  const res = await get("/protein-intake-calc/");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("location"), null);
});


test("publisher pages load Google's CMP and keep existing CSP restrictions", async () => {
  const res = await get("/protein-intake-calc/");
  assert.equal(res.status, 200);
  let head = "";
  handlers.get("head").element({ append(text) { head += text; } });
  assert.match(head, /fundingchoicesmessages\.google\.com\/i\/pub-6324953789479730/);
  let csp = "default-src 'self'; script-src 'self' 'sha256-abc'; frame-src 'self'; connect-src 'self'; object-src 'none'";
  handlers.get('meta[http-equiv="Content-Security-Policy"]').element({
    getAttribute() { return csp; }, setAttribute(name, value) { csp = value; },
  });
  assert.equal(csp.match(/https:\/\/fundingchoicesmessages\.google\.com/g).length, 3);
  assert.ok(csp.includes("'sha256-abc'") && csp.includes("object-src 'none'"));
});
