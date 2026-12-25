/**
 * The website at denofy.com: explains the software and links to the forum. No dependencies, no cookies, no scripts.
 * SITE_OPERATOR (lines separated by "|") and SITE_EMAIL fill the legal notice, so that no address is in the source code.
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { type Lang, texts } from "./texts.ts";

const REPO = "https://github.com/Soup-97/Denofy", FORUM = process.env.FORUM_URL ?? "https://forum.denofy.com", SITE = process.env.SITE_URL ?? "https://denofy.com";
const operator = (process.env.SITE_OPERATOR ?? "").split("|").map((x) => x.trim()).filter(Boolean), email = process.env.SITE_EMAIL ?? "";
const legal = operator.length > 0 && email !== "";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const at = (l: Lang, path = "/") => (l === "de" ? "/de" : "") + path;

const TYPES: Record<string, string> = { css: "text/css; charset=utf-8", svg: "image/svg+xml", png: "image/png", webp: "image/webp", woff2: "font/woff2" };
const files = new Map<string, { type: string; body: Buffer }>();
const add = (name: string, from: string) => files.set(`/files/${name}`, { type: TYPES[name.split(".").at(-1)!], body: readFileSync(fileURLToPath(new URL(from, import.meta.url))) });
add("site.css", "./site.css");
for (const f of ["icon.svg", "icon-192.png", "geist-latin.woff2", "geist-latin-ext.woff2"]) add(f, `../public/${f}`);
for (const f of ["forum", "topic", "gallery", "home", "admin", "phone"]) add(`${f}.webp`, `../docs/images/${f}.webp`);

function page(l: Lang, path: string, title: string, body: string, index = true): string {
  const t = texts[l], other: Lang = l === "en" ? "de" : "en";
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(t.description)}">${index ? `
<link rel="canonical" href="${SITE}${at(l, path)}"><link rel="alternate" hreflang="en" href="${SITE}${at("en", path)}"><link rel="alternate" hreflang="de" href="${SITE}${at("de", path)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(t.description)}"><meta property="og:image" content="${SITE}/files/forum.webp"><meta property="og:type" content="website">` : `<meta name="robots" content="noindex">`}
<link rel="icon" href="/files/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/files/icon-192.png"><link rel="stylesheet" href="/files/site.css"></head>
<body><header><div class="in"><a class="brand" href="${at(l)}"><img src="/files/icon.svg" alt="" width="36" height="36">Denofy</a>
<nav><a class="wide" href="${at(l)}#features">${t.nav.features}</a><a class="wide" href="${at(l)}#install">${t.nav.run}</a><a href="${FORUM}">${t.nav.forum}</a><a class="wide" href="${REPO}">GitHub</a><a href="${at(other, index ? path : "/")}" lang="${other}" hreflang="${other}">${t.nav.other}</a></nav></div></header>
<main>${body}</main>
<footer><div class="in"><span>© ${new Date().getFullYear()} Denofy</span><nav><a href="${FORUM}">${t.nav.forum}</a><a href="${REPO}">GitHub</a><a href="${REPO}/blob/main/docs/MANUAL.md">${t.foot.manual}</a>${legal ? `<a href="${at(l, "/imprint")}">${t.foot.imprint}</a><a href="${at(l, "/privacy")}">${t.foot.privacy}</a>` : ""}</nav></div></footer></body></html>`;
}

function home(l: Lang): string {
  const t = texts[l], code = (lines: string[]) => `<pre tabindex="0"><code>${lines.map(esc).join("\n")}</code></pre>`;
  const shot = (name: string, alt: string, lazy = true) => `<img src="/files/${name}.webp" alt="${esc(alt)}" width="1800" height="1125"${lazy ? ' loading="lazy"' : ""}>`;
  return page(l, "/", t.title, `
<section class="hero"><div class="in"><h1>${t.head}</h1><p>${t.lead}</p><p class="go"><a class="btn" href="#install">${t.install}</a><a class="btn quiet" href="${FORUM}">${t.visit}</a></p>${shot("forum", t.shot, false)}</div></section>
<section id="features"><div class="in"><h2>${t.partsHead}</h2><p class="lead">${t.partsLead}</p><ul class="parts">${t.parts.map(([img, head, text, alt]) => `<li>${shot(img, alt)}<h3>${head}</h3><p>${text}</p></li>`).join("")}</ul></div></section>
<section class="phone"><div class="in"><div><h2>${t.phoneHead}</h2><p>${t.phoneText}</p></div><img src="/files/phone.webp" alt="${esc(t.phoneShot)}" width="1680" height="1067" loading="lazy"></div></section>
<section><div class="in"><h2>${t.whyHead}</h2><dl>${t.why.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div></section>
<section id="install" class="run"><div class="in"><div><h2>${t.runHead}</h2><p>${t.runLead}</p>${code([`git clone ${REPO}`, "cd Denofy", "npm start"])}</div>
<div><h2>${t.serverHead}</h2><p>${t.serverLead}</p>${code([`git clone ${REPO}`, "sudo sh Denofy/install.sh"])}</div>
<p class="go"><a class="btn" href="${REPO}/blob/main/docs/INSTALL.md">${t.docs}</a><a class="btn quiet" href="${REPO}">${t.source}</a></p></div></section>
<section><div class="in state"><h2>${t.stateHead}</h2><p>${t.state} <a href="${REPO}/blob/main/ROADMAP.md">${t.roadmap}</a></p></div></section>`);
}

const text = (body: string) => `<section><div class="in text">${body}</div></section>`;
const address = () => `<p>${operator.map(esc).join("<br>")}</p>`, mail = () => `<p><a href="mailto:${esc(email)}">${esc(email)}</a></p>`;
function imprint(l: Lang): string {
  const t = texts[l].imprint;
  return page(l, "/imprint", `${t.head} – Denofy`, text(`<h1>${t.head}</h1><h2>${t.law}</h2>${address()}<h2>${t.contact}</h2>${mail()}<h2>${t.content}</h2>${address()}<p>${t.dispute}</p>`));
}
function privacy(l: Lang): string {
  const t = texts[l].privacy;
  return page(l, "/privacy", `${t.head} – Denofy`, text(`<h1>${t.head}</h1><h2>${t.controller}</h2>${address()}${mail()}${t.parts.map(([a, b]) => `<h2>${a}</h2><p>${b}</p>`).join("")}`));
}
const missing = (l: Lang) => page(l, "/", `${texts[l].missing} – Denofy`, text(`<h1>${texts[l].missing}</h1><p>${texts[l].missingText}</p><p class="go"><a class="btn" href="${at(l)}">${texts[l].home}</a></p>`), false);

const pages = new Map<string, string>();
for (const l of ["en", "de"] as const) {
  pages.set(at(l), home(l));
  if (legal) { pages.set(at(l, "/imprint"), imprint(l)); pages.set(at(l, "/privacy"), privacy(l)); }
}

const HEADERS = {
  "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Strict-Transport-Security": "max-age=31536000",
};

export const server = createServer((q, r) => {
  const send = (status: number, type: string, body: string | Buffer, cache = "no-cache") => { r.writeHead(status, { ...HEADERS, "Content-Type": type, "Cache-Control": cache, "Content-Length": Buffer.byteLength(body) }); r.end(q.method === "HEAD" ? undefined : body); };
  const go = (to: string) => { r.writeHead(301, { ...HEADERS, Location: to }); r.end(); };
  if (q.method !== "GET" && q.method !== "HEAD") return send(405, "text/plain", "Only GET");
  const path = (q.url ?? "/").split("?")[0];
  if (path === "/health") return send(200, "text/plain", "ok");
  if (q.headers.host?.startsWith("www.")) return go(SITE + (pages.has(path) ? path : "/"));
  if (path === "/de") return go("/de/");
  if (path === "/robots.txt") return send(200, "text/plain", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  if (path === "/sitemap.xml") return send(200, "application/xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages.keys()].map((p) => `<url><loc>${SITE}${p}</loc></url>`).join("")}</urlset>`);
  const file = files.get(path);
  if (file) return send(200, file.type, file.body, "public, max-age=3600");
  const found = pages.get(path);
  if (found) return send(200, "text/html; charset=utf-8", found);
  send(404, "text/html; charset=utf-8", missing(path.startsWith("/de/") ? "de" : "en"));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(process.env.PORT ?? 8080), process.env.HOST ?? "127.0.0.1", () => console.log("Website is running"));
  process.on("SIGTERM", () => server.close(() => process.exit(0)));
}
