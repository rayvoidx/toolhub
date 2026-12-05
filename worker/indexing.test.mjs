// Run: node --test worker/*.test.mjs
// Indexing rule for AdSense review (2026-12-05): the home page and the indexed category hubs list only
// indexable tools, a hub with fewer than 3 tools carries noindex, and sitemap.xml lists no noindex page.
// The home cards, hubs and sitemap come from an external generator; this test fails when a rerun breaks the rule.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(root + rel, "utf8");
const isNoindex = (html) => /<meta\s+name="robots"\s+content="[^"]*\bnoindex\b/i.test(html);
const MIN_HUB_TOOLS = 3;
// Pocket workspace: a Korean-only app page, noindex on purpose, linked only from the Korean home (js/i18n.js
// stamps <template data-lang-only="ko"> content in for Korean only; template content is not rendered otherwise).
const NOINDEX_ALLOWED_IN_LANG_TEMPLATES = new Set(["/workspace/"]);

// Same lookup order as worker/index.js: root assets first, then the internal services/ directory.
function pageFile(pathname) {
  const p = decodeURIComponent(pathname).replace(/^\/services(?=\/)/, "");
  const rels = p.endsWith("/") ? [`${p}index.html`] : [p, `${p}.html`];
  for (const prefix of ["", "services"]) {
    for (const r of rels) {
      const rel = (prefix + r).replace(/^\//, "");
      if (existsSync(root + rel) && statSync(root + rel).isFile()) return rel;
    }
  }
  return null;
}

const hubs = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${root}${d.name}/index.html`) && read(`${d.name}/index.html`).includes('id="cat-h1"'))
  .map((d) => d.name)
  .sort();
const indexedHubs = hubs.filter((h) => !isNoindex(read(`${h}/index.html`)));
const toolCards = (html) => (html.match(/<a class="tool-item"/g) || []).length;

// Links from one page to pages of this site: [{ path, inLangTemplate }]
function siteLinks(html, pageURL) {
  const templates = [...html.matchAll(/<template data-lang-only="[^"]*">[\s\S]*?<\/template>/g)].map((m) => [m.index, m.index + m[0].length]);
  const links = [];
  for (const m of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
    let u;
    try { u = new URL(m[1].replace(/&amp;/g, "&"), pageURL); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || u.hostname !== "tool-hub.me") continue;
    if (/\.(?!html$)[a-z0-9]+$/i.test(u.pathname)) continue; // xml, txt, images and other assets
    links.push({ path: u.pathname, inLangTemplate: templates.some(([a, b]) => m.index > a && m.index < b) });
  }
  return links;
}

test("category hubs are found", () => {
  assert.ok(hubs.length >= 7, `expected the category hubs, found: ${hubs.join(", ")}`);
  assert.ok(indexedHubs.length >= 1, "no indexed hub left");
});

test("home and indexed hubs link no noindex page", () => {
  const pages = [["index.html", "https://tool-hub.me/"], ...indexedHubs.map((h) => [`${h}/index.html`, `https://tool-hub.me/${h}/`])];
  for (const [rel, pageURL] of pages) {
    const links = siteLinks(read(rel), pageURL);
    assert.ok(links.length > 0, `${rel}: no site links found`);
    for (const { path, inLangTemplate } of links) {
      const file = pageFile(path);
      assert.ok(file, `${rel}: link to ${path} does not resolve to a page`);
      if (!isNoindex(read(file))) continue;
      assert.ok(inLangTemplate && NOINDEX_ALLOWED_IN_LANG_TEMPLATES.has(path), `${rel}: links ${path}, which carries robots noindex`);
    }
  }
});

test("sitemap.xml lists only existing pages without noindex", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  assert.ok(locs.length > 0, "sitemap.xml has no <loc>");
  for (const loc of locs) {
    const u = new URL(loc);
    assert.equal(u.hostname, "tool-hub.me", `${loc}: foreign host`);
    const file = pageFile(u.pathname);
    assert.ok(file, `${loc}: no page behind this URL`);
    assert.ok(!isNoindex(read(file)), `${loc}: listed in sitemap.xml but carries robots noindex`);
  }
  for (const h of indexedHubs) assert.ok(locs.includes(`https://tool-hub.me/${h}/`), `indexed hub /${h}/ missing from sitemap.xml`);
});

test(`indexed hubs have at least ${MIN_HUB_TOOLS} tool cards; thinner hubs carry noindex`, () => {
  for (const h of hubs) {
    const html = read(`${h}/index.html`);
    if (toolCards(html) < MIN_HUB_TOOLS) assert.ok(isNoindex(html), `/${h}/ lists ${toolCards(html)} tools but is indexable`);
  }
  for (const h of indexedHubs) assert.ok(toolCards(read(`${h}/index.html`)) >= MIN_HUB_TOOLS, `/${h}/ is indexed with fewer than ${MIN_HUB_TOOLS} tools`);
});

test("home and hub inline scripts match their CSP hashes", () => {
  for (const rel of ["index.html", ...hubs.map((h) => `${h}/index.html`)]) {
    const html = read(rel);
    const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] || "";
    assert.ok(csp, `${rel}: no CSP meta`);
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      const h = `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`;
      assert.ok(csp.includes(h), `${rel}: CSP missing hash ${h}`);
    }
  }
});
