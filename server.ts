/**
 * The website at denofy.com: explains the software and links to the forum. No dependencies, no cookies. Everything can be read and used without the two small scripts.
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

const TYPES: Record<string, string> = { js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", png: "image/png", webp: "image/webp", woff2: "font/woff2" };
const files = new Map<string, { type: string; body: Buffer; v: string }>();
const add = (name: string, from: string) => {
  const body = readFileSync(fileURLToPath(new URL(from, import.meta.url)));
  files.set(`/files/${name}`, { type: TYPES[name.split(".").at(-1)!], body, v: createHash("sha256").update(body).digest("hex").slice(0, 10) });
};
for (const f of ["site.css", "look.js", "site.js"]) add(f, `./${f}`);
for (const f of ["icon.svg", "icon-192.png", "geist-latin.woff2", "geist-latin-ext.woff2"]) add(f, `./public/${f}`);
const CLIPS = ["reply", "search", "style", "phone"], STILLS = ["gallery", "download", "home", "blogs", "data", "permissions", ...["check", "database", "account"].flatMap((x) => [`installer-${x}`, `installer-${x}-de`])];
for (const f of ["forum", ...[...STILLS, ...CLIPS, ...CLIPS.map((x) => `${x}@`)].flatMap((x) => [x.replace("@", "-still"), x.replace("@", "") + "-dark" + (x.endsWith("@") ? "-still" : "")])]) add(`${f}.webp`, `./images/${f}.webp`);
/** The version in the address changes with the file, so that browsers never show a new page with an old style sheet. */
const link = (name: string) => `/files/${name}?v=${files.get(`/files/${name}`)!.v}`;
/** Texts name files. Those in docs/ are in Denofy/docs and lead to the pages of the documentation, with the addresses of its docusaurus.config.ts. Others are in the source code of the forum. */
const doc = (path: string) => {
  const [, folder, name, part = ""] = path.match(/^docs\/(guide\/)?([\w-]+)\.md(#.*)?$/) ?? [];
  return name ? `${DOCS}/${folder ?? "reference/"}${name.toLowerCase()}${part}` : `${REPO}/blob/main/${path}`;
};

/** The signs are those of the forum, from Lucide (ISC license). */
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.93 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  device: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', down: '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  layers: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  shield: '<path d="M20 13c0 5-3.500 7.500-7.660 8.950a1 1 0 0 1-.670-.010C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.240-2.720a1.170 1.170 0 0 1 1.520 0C14.510 3.810 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.500-2 4-4.500 4H15a2 2 0 0 0-1.500 3.300c.7.900.2 2.700-1.500 2.700z"/><path d="M7.500 12h.01M10 7.500h.01M15 7.500h.01"/>',
  gauge: '<path d="m12 14 4-4M3.340 19a10 10 0 1 1 17.320 0"/>',
  calendar: '<path d="M8 2v4M16 2v4M3 10h18"/><rect width="18" height="18" x="3" y="4" rx="2"/>',
  pause: '<path d="M9 5v14M15 5v14"/>', play: '<path d="m7 4 13 8-13 8z"/>',
};
const icon = (name: string) => `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name as keyof typeof ICONS]}</svg>`;
const LANGS: [Lang, string][] = [["en", "English"], ["de", "Deutsch"]];

function page(l: Lang, path: string, title: string, body: string, index = true): string {
  const t = texts[l];
  const looks = `<div class="looks" role="group" aria-label="${t.looks.head}">${([["auto", "device"], ["light", "sun"], ["dark", "moon"]] as const).map(([k, sign]) => `<button type="button" data-look="${k}" aria-pressed="${k === "auto"}" title="${t.looks[k]}" aria-label="${t.looks[k]}">${icon(sign)}</button>`).join("")}</div>`;
  const langs = LANGS.map(([k, name]) => `<a href="${at(k, index ? path : "/")}" lang="${k}" hreflang="${k}" data-lang${k === l ? ' aria-current="true"' : ""}>${name}${k === l ? icon("check") : ""}</a>`).join("");
  const parts = `<div class="tour">${t.menu.map(([id, sign, name, what]) => `<a href="${at(l)}#${id}">${icon(sign)}<span><b>${name}</b><small>${what}</small></span></a>`).join("")}</div>`;
  const links = `<a href="${doc("docs/MANUAL.md")}">${t.nav.docs}</a><a href="${FORUM}">${t.nav.forum}</a><a href="${REPO}">GitHub</a>`;
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(t.description)}">${index ? `
<link rel="canonical" href="${SITE}${at(l, path)}"><link rel="alternate" hreflang="en" href="${SITE}${at("en", path)}"><link rel="alternate" hreflang="de" href="${SITE}${at("de", path)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(t.description)}"><meta property="og:image" content="${SITE}/files/forum.webp"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${at(l, path)}"><meta name="twitter:card" content="summary_large_image">` : `<meta name="robots" content="noindex">`}
<link rel="icon" href="${link("icon.svg")}" type="image/svg+xml"><link rel="apple-touch-icon" href="${link("icon-192.png")}"><link rel="stylesheet" href="${link("site.css")}"><script src="${link("look.js")}"></script><script src="${link("site.js")}" defer></script></head>
<body><a class="skip" href="#content">${t.nav.skip}</a><header><div class="in"><a class="brand" href="${at(l)}"><img src="${link("icon.svg")}" alt="" width="34" height="34">Denofy <small>Beta</small></a>
<nav class="wide" aria-label="${t.nav.main}"><details class="drop"><summary>${t.nav.features}${icon("down")}</summary><div class="panel">${parts}</div></details>${links}</nav>
<div class="tools">${looks}<details class="drop lang"><summary aria-label="${t.nav.language}: ${LANGS.find(([k]) => k === l)![1]}">${icon("globe")}<span>${l.toUpperCase()}</span>${icon("down")}</summary><nav class="panel" aria-label="${t.nav.language}">${langs}</nav></details><a class="btn" href="${at(l)}#install">${t.nav.run}</a>
<details class="menu"><summary aria-label="${t.nav.menu}"><i></i></summary><nav class="sheet" aria-label="${t.nav.main}">${parts}<div class="links">${links}</div><div class="choose"><div class="langs">${langs}</div>${looks}</div><a class="btn" href="${at(l)}#install">${t.install}</a></nav></details></div></div></header>
<main id="content">${body}</main>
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
  const t = texts[l], code = (lines: string[]) => `<div class="code" data-copy="${t.copy}" data-copied="${t.copied}"><pre tabindex="0"><code>${lines.map(esc).join("\n")}</code></pre></div>`;
  /** Both looks are in the page, and the style sheet shows one. A hidden picture is not loaded. */
  const pair = (one: (dark: string, cls: string) => string) => `<span class="pair">${one("", "on-light")}${one("-dark", "on-dark")}</span>`;
  const img = (src: string, alt: string, w: number, h: number, more = "") => `<img src="${link(`${src}.webp`)}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy"${more}>`;
  const both = (name: string, alt: string, w: number, h: number) => pair((dark, cls) => `<span class="${cls}">${img(name + dark, alt, w, h)}</span>`);
  const clip = (name: string, alt: string, w: number, h: number, cls = "") => `<div class="clip ${name} ${cls}">${pair((dark, look) => { const still = link(`${name}${dark}-still.webp`); return `<picture class="${look}"><source media="(prefers-reduced-motion: reduce)" srcset="${still}">${img(name + dark, alt, w, h, ` data-still="${still}"`)}</picture>`; })}<button type="button" class="stop" data-pause="${t.clips.pause}" data-play="${t.clips.play}" aria-label="${t.clips.pause}">${icon("pause")}${icon("play")}</button></div>`;
  const more = (label?: string, path?: string) => label && path ? ` <a href="${doc(path)}">${label}</a>` : "";
  const pairs = (list: string[][]) => `<dl>${list.map(([a, b, label, path]) => `<div><dt>${a}</dt><dd>${b}${more(label, path)}</dd></div>`).join("")}</dl>`;
  return page(l, "/", t.title, `
<section class="hero"><div class="in"><div class="say"><h1>${t.head}</h1><div><p>${t.lead}</p><p class="go"><a class="btn" href="#install">${t.install}</a><a class="btn quiet" href="${FORUM}">${t.visit}</a></p><p class="facts">${t.facts}</p></div></div>
${clip("reply", t.shot, 1440, 900, "large")}${clip("phone", t.phoneShot, 560, 1120, "narrow")}</div></section>
<section id="found"><div class="in split"><div><h2>${t.foundHead}</h2>${t.found.map((x) => `<p>${x}</p>`).join("")}</div>${clip("search", t.foundShot, 1300, 813)}</div></section>
<section id="features" class="pale"><div class="in"><h2>${t.partsHead}</h2><p class="lead">${t.partsLead}</p><ul class="parts">${t.parts.map(([name, head, body, alt]) => `<li class="${name || "date"}">${name ? both(name, alt, 1215, 844) : icon("calendar")}<div><h3>${head}</h3><p>${body}</p></div></li>`).join("")}</ul></div></section>
<section id="phone"><div class="in"><div><h2>${t.phoneHead}</h2><p>${t.phoneText}</p></div>${clip("phone", t.phoneShot, 560, 1120)}</div></section>
<section id="rights" class="pale"><div class="in"><h2>${t.rightsHead}</h2><div class="rights">${pairs(t.rights)}${both("permissions", t.rightsShot, 1800, 1080)}</div></div></section>
<section id="own"><div class="in"><h2>${t.ownHead}</h2><p class="lead">${t.ownLead}</p>${clip("style", t.styleShot, 1280, 801)}${pairs(t.own)}<figure><figcaption>${t.codeHead}</figcaption>${code([EXAMPLE])}</figure></div></section>
<section id="speed" class="speed"><div class="in split"><div><h2>${t.speedHead}</h2><p>${t.speed}</p><p><a href="${doc("docs/PERFORMANCE.md")}">${t.speedLink}</a></p></div><div><table>${t.speedRows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("")}</table><p class="note">${t.speedNote}</p></div></div></section>
<section id="all"><div class="in"><h2>${t.allHead}</h2><div class="all">${t.all.map(([head, items]) => `<div><h3>${head}</h3><ul>${(items as string[]).map((x) => `<li>${icon("check")}${x}</li>`).join("")}</ul></div>`).join("")}</div></div></section>
<section id="run" class="pale"><div class="in"><h2>${t.whyHead}</h2>${pairs(t.why)}</div></section>
<section id="install"><div class="in run"><div><h2>${t.runHead}</h2><p>${t.runLead}</p>${code(["docker run -d --name denofy-try -p 127.0.0.1:5432:5432 \\", "  -e POSTGRES_USER=denofy -e POSTGRES_PASSWORD=try postgres:17-alpine", `git clone ${REPO}`, "cd Denofy", "npm ci --omit=peer", "npm start"])}</div>
<div><h2>${t.serverHead}</h2><p>${t.serverLead}</p>${code([`git clone ${REPO}`, "sudo sh Denofy/install.sh"])}</div>
<div class="setup"><h3>${t.setupHead}</h3><p>${t.setupLead}</p><ol>${t.setup.map(([name, head, body, alt]) => `<li>${both(`installer-${name}${l === "de" ? "-de" : ""}`, alt, 1080, 1320)}<h4>${head}</h4><p>${body}</p></li>`).join("")}</ol></div>
<p class="go"><a class="btn" href="${doc("docs/guide/install.md")}">${t.docs}</a><a class="btn quiet" href="${REPO}">${t.source}</a></p></div></section>
<section id="state" class="pale"><div class="in split even"><div><h2>${t.stateHead}</h2><p>${t.state} <a href="${doc("ROADMAP.md")}">${t.roadmap}</a></p></div><div><h2>${t.joinHead}</h2><ul class="join">${t.join.map(([name, path]) => `<li><a href="${path ? `${REPO}/${path}` : FORUM}">${name}</a></li>`).join("")}</ul></div></div></section>`);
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
  "Content-Security-Policy": "default-src 'none'; img-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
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
