/**
 * The website at denofy.com: explains the software and links to the forum. No dependencies, no cookies, no scripts.
 * SITE_OPERATOR (lines separated by "|") and SITE_EMAIL fill the legal notice, so that no address is in the source code.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { type Lang, texts } from "./texts.ts";

const REPO = "https://github.com/Denofy/Denofy", FORUM = process.env.FORUM_URL ?? "https://forum.denofy.com", SITE = process.env.SITE_URL ?? "https://denofy.com", DOCS = process.env.DOCS_URL ?? "https://docs.denofy.com";
const operator = (process.env.SITE_OPERATOR ?? "").split("|").map((x) => x.trim()).filter(Boolean), email = process.env.SITE_EMAIL ?? "";
const legal = operator.length > 0 && email !== "";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const at = (l: Lang, path = "/") => (l === "de" ? "/de" : "") + path;

const TYPES: Record<string, string> = { css: "text/css; charset=utf-8", svg: "image/svg+xml", png: "image/png", webp: "image/webp", woff2: "font/woff2" };
const files = new Map<string, { type: string; body: Buffer; v: string }>();
const add = (name: string, from: string) => {
  const body = readFileSync(fileURLToPath(new URL(from, import.meta.url)));
  files.set(`/files/${name}`, { type: TYPES[name.split(".").at(-1)!], body, v: createHash("sha256").update(body).digest("hex").slice(0, 10) });
};
add("site.css", "./site.css");
for (const f of ["icon.svg", "icon-192.png", "geist-latin.woff2", "geist-latin-ext.woff2"]) add(f, `./public/${f}`);
for (const f of ["forum", "forum-dark", "gallery", "download", "home", "phone"]) add(`${f}.webp`, `./images/${f}.webp`);
for (const f of ["small", "found", "solved", "permissions"]) for (const x of ["", "-dark"]) add(`${f}${x}.webp`, `./images/${f}${x}.webp`);
/** The version in the address changes with the file, so that browsers never show a new page with an old style sheet. */
const link = (name: string) => `/files/${name}?v=${files.get(`/files/${name}`)!.v}`;
/** Texts name files. Those in docs/ are in Denofy/docs and lead to the pages of the documentation, with the addresses of its docusaurus.config.ts. Others are in the source code of the forum. */
const doc = (path: string) => {
  const [, folder, name, part = ""] = path.match(/^docs\/(guide\/)?([\w-]+)\.md(#.*)?$/) ?? [];
  return name ? `${DOCS}/${folder ?? "reference/"}${name.toLowerCase()}${part}` : `${REPO}/blob/main/${path}`;
};

function page(l: Lang, path: string, title: string, body: string, index = true): string {
  const t = texts[l], other: Lang = l === "en" ? "de" : "en";
  const links = `<a href="${at(l)}#features">${t.nav.features}</a><a href="${doc("docs/MANUAL.md")}">${t.nav.docs}</a><a href="${FORUM}">${t.nav.forum}</a><a href="${REPO}">GitHub</a><a href="${at(other, index ? path : "/")}" lang="${other}" hreflang="${other}">${t.nav.other}</a>`;
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(t.description)}">${index ? `
<link rel="canonical" href="${SITE}${at(l, path)}"><link rel="alternate" hreflang="en" href="${SITE}${at("en", path)}"><link rel="alternate" hreflang="de" href="${SITE}${at("de", path)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(t.description)}"><meta property="og:image" content="${SITE}/files/forum.webp"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${at(l, path)}"><meta name="twitter:card" content="summary_large_image">` : `<meta name="robots" content="noindex">`}
<link rel="icon" href="${link("icon.svg")}" type="image/svg+xml"><link rel="apple-touch-icon" href="${link("icon-192.png")}"><link rel="stylesheet" href="${link("site.css")}"></head>
<body><header><div class="in"><a class="brand" href="${at(l)}"><img src="${link("icon.svg")}" alt="" width="36" height="36">Denofy <small>Beta</small></a>
<nav class="wide">${links}<a class="btn" href="${at(l)}#install">${t.nav.run}</a></nav>
<details class="menu"><summary>${t.nav.menu}</summary><nav><a href="${at(l)}#install">${t.nav.run}</a>${links}</nav></details></div></header>
<main>${body}</main>
<footer><div class="in"><div class="cols"><a class="brand" href="${at(l)}"><img src="${link("icon.svg")}" alt="" width="36" height="36">Denofy</a>
${t.foot.columns.map(([head, items]) => `<nav aria-label="${head}"><h2>${head}</h2>${(items as string[][]).map(([name, path]) => `<a href="${doc(path)}">${name}</a>`).join("")}</nav>`).join("")}
<nav aria-label="${t.foot.community}"><h2>${t.foot.community}</h2><a href="${FORUM}">${t.nav.forum}</a><a href="${REPO}">GitHub</a>${legal ? `<a href="${at(l, "/imprint")}">${t.foot.imprint}</a><a href="${at(l, "/privacy")}">${t.foot.privacy}</a>` : ""}</nav></div>
<p>© ${new Date().getFullYear()} Denofy. ${t.foot.note}</p></div></footer></body></html>`;
}

const EXAMPLE = `import { html, type Extension } from "../../src/extension.ts";

export default {
  setup(api) {
    api.settings([{
      name: "text", label: "Greeting",
      value: "Be kind to each other.",
    }]);
    api.block("home.top", () =>
      html\`<p class="note">\${api.option("text")}</p>\`);
  },
} satisfies Extension;`;

function home(l: Lang): string {
  const t = texts[l], code = (lines: string[]) => `<pre tabindex="0"><code>${lines.map(esc).join("\n")}</code></pre>`;
  const img = (name: string, alt: string, w: number, h: number) => `<img src="${link(`${name}.webp`)}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy">`;
  const both = (name: string, alt: string, w: number, h: number) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${link(`${name}-dark.webp`)}">${img(name, alt, w, h)}</picture>`;
  const more = (label?: string, path?: string) => label && path ? ` <a href="${doc(path)}">${label}</a>` : "";
  const pairs = (list: string[][]) => `<dl>${list.map(([a, b, label, path]) => `<div><dt>${a}</dt><dd>${b}${more(label, path)}</dd></div>`).join("")}</dl>`;
  const small = "(max-width: 860px)", dark = "(prefers-color-scheme: dark)";
  return page(l, "/", t.title, `
<section class="hero"><div class="in"><div class="say"><h1>${t.head}</h1><p>${t.lead}</p><p class="go"><a class="btn" href="#install">${t.install}</a><a class="btn quiet" href="${FORUM}">${t.visit}</a></p><p class="facts">${t.facts}</p></div>
<picture><source media="${small} and ${dark}" srcset="${link("small-dark.webp")}" width="780" height="1280"><source media="${small}" srcset="${link("small.webp")}" width="780" height="1280"><source media="${dark}" srcset="${link("forum-dark.webp")}"><img src="${link("forum.webp")}" alt="${esc(t.shot)}" width="1800" height="1125"></picture></div></section>
<section><div class="in split"><div><h2>${t.foundHead}</h2>${t.found.map((x) => `<p>${x}</p>`).join("")}</div><div class="trail">${both("found", t.foundShot, 1520, 400)}${both("solved", t.solvedShot, 1520, 960)}</div></div></section>
<section id="features" class="pale"><div class="in"><h2>${t.partsHead}</h2><p class="lead">${t.partsLead}</p><ul class="parts">${t.parts.map(([name, head, body, alt]) => `<li>${name ? `<div class="crop ${name}">${img(name, alt, 1800, 1125)}</div>` : ""}<h3>${head}</h3><p>${body}</p></li>`).join("")}</ul></div></section>
<section><div class="in"><h2>${t.rightsHead}</h2><div class="rights">${pairs(t.rights)}${both("permissions", t.rightsShot, 1800, 1080)}</div></div></section>
<section class="phone pale"><div class="in"><div><h2>${t.phoneHead}</h2><p>${t.phoneText}</p></div>${img("phone", t.phoneShot, 1680, 1067)}</div></section>
<section><div class="in"><h2>${t.allHead}</h2><div class="all">${t.all.map(([head, items]) => `<div><h3>${head}</h3><ul>${(items as string[]).map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div></div></section>
<section class="speed"><div class="in split"><div><h2>${t.speedHead}</h2><p>${t.speed}</p><p><a href="${doc("docs/PERFORMANCE.md")}">${t.speedLink}</a></p></div><div><table>${t.speedRows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("")}</table><p class="note">${t.speedNote}</p></div></div></section>
<section><div class="in"><h2>${t.whyHead}</h2>${pairs(t.why)}</div></section>
<section class="pale"><div class="in"><h2>${t.ownHead}</h2><p class="lead">${t.ownLead}</p><div class="own">${pairs(t.own)}<figure><figcaption>${t.codeHead}</figcaption>${code([EXAMPLE])}</figure></div></div></section>
<section id="install"><div class="in run"><div><h2>${t.runHead}</h2><p>${t.runLead}</p>${code([`git clone ${REPO}`, "cd Denofy", "npm start"])}</div>
<div><h2>${t.serverHead}</h2><p>${t.serverLead}</p>${code([`git clone ${REPO}`, "sudo sh Denofy/install.sh"])}</div>
<p class="go"><a class="btn" href="${doc("docs/guide/install.md")}">${t.docs}</a><a class="btn quiet" href="${REPO}">${t.source}</a></p></div></section>
<section class="pale"><div class="in split even"><div><h2>${t.stateHead}</h2><p>${t.state} <a href="${doc("ROADMAP.md")}">${t.roadmap}</a></p></div><div><h2>${t.joinHead}</h2><ul class="join">${t.join.map(([name, path]) => `<li><a href="${path ? `${REPO}/${path}` : FORUM}">${name}</a></li>`).join("")}</ul></div></div></section>`);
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
  const [path, query] = (q.url ?? "/").split("?");
  if (path === "/health") return send(200, "text/plain", "ok");
  if (q.headers.host?.startsWith("www.")) return go(SITE + (pages.has(path) ? path : "/"));
  if (path === "/de") return go("/de/");
  if (path === "/robots.txt") return send(200, "text/plain", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  if (path === "/sitemap.xml") return send(200, "application/xml", `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pages.keys()].map((p) => `<url><loc>${SITE}${p}</loc></url>`).join("")}</urlset>`);
  const file = files.get(path);
  if (file) return send(200, file.type, file.body, query === `v=${file.v}` ? "public, max-age=31536000, immutable" : "public, max-age=3600");
  const found = pages.get(path);
  if (found) return send(200, "text/html; charset=utf-8", found);
  send(404, "text/html; charset=utf-8", missing(path.startsWith("/de/") ? "de" : "en"));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(process.env.PORT ?? 8080), process.env.HOST ?? "127.0.0.1", () => console.log("Website is running"));
  process.on("SIGTERM", () => server.close(() => process.exit(0)));
}
