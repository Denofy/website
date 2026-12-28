import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

process.env.SITE_OPERATOR = "Jane <Doe>|1 Example Street";
process.env.SITE_EMAIL = "jane@example.org";
const { server } = await import("../server.ts");
let base = "";
before(() => new Promise<void>((done) => { server.listen(0, "127.0.0.1", () => { base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; done(); }); }));
after(() => { server.closeAllConnections(); server.close(); });

test("Website: both languages, and everything a page loads is there", async () => {
  for (const [path, lang] of [["/", "en"], ["/de/", "de"]]) {
    const r = await fetch(base + path), body = await r.text();
    assert.equal(r.status, 200);
    assert.ok(body.includes(`<html lang="${lang}">`) && body.includes("https://forum.denofy.com") && !body.includes("undefined"));
    for (const [, file] of body.matchAll(/(?:src|href)="(\/files\/[^"]+)"/g)) assert.equal((await fetch(base + file)).status, 200, file);
    for (const [, id] of body.matchAll(/href="[^":]*#([^"]+)"/g)) assert.ok(body.includes(`id="${id}"`), id);
    for (const [tag] of body.matchAll(/<script[^>]*>[^<]?/g)) assert.match(tag, /^<script src="\/files\/[^"]+"( defer)?>$/, "the content security policy forbids scripts in the page");
    for (const [, file] of body.matchAll(/data-still="([^"]+)"/g)) assert.equal((await fetch(base + file)).status, 200, file);
    assert.equal(body.match(/class="on-light"/g)?.length, body.match(/class="on-dark"/g)?.length);
    assert.ok(!/ style="/.test(body), "the content security policy forbids styles in the page");
    for (const [, file] of body.matchAll(/srcset="([^"]+)"/g)) assert.equal((await fetch(base + file)).status, 200, file);
  }
});

test("Website: links to the documentation have its addresses", async () => {
  for (const path of ["/", "/de/"]) {
    const body = await (await fetch(base + path)).text();
    assert.ok([...body.matchAll(/href="https:\/\/docs\.denofy\.com\/(guide|reference)\/[\w-]+[#"]/g)].length > 10);
    assert.ok(!body.includes("/blob/main/docs/"));
    assert.ok(body.includes('href="https://github.com/Denofy/Denofy/blob/main/CHANGELOG.md"'));
  }
});

test("Website: the pages of the documentation exist", { skip: !process.env.CHECK_DOCS && "needs the internet, set CHECK_DOCS=1" }, async () => {
  const links = new Set<string>();
  for (const path of ["/", "/de/"]) for (const [, link] of (await (await fetch(base + path)).text()).matchAll(/href="(https:\/\/docs\.denofy\.com\/[^"#]+)/g)) links.add(link);
  for (const link of links) assert.equal((await fetch(link)).status, 200, link);
});

test("Website: files keep their address only as long as they stay the same", async () => {
  const css = (await (await fetch(base)).text()).match(/href="(\/files\/site\.css\?v=\w+)"/)![1], cache = async (path: string) => (await fetch(base + path)).headers.get("cache-control")!;
  assert.match(await cache(css), /immutable/);
  assert.doesNotMatch(await cache("/files/site.css?v=old"), /immutable/);
  assert.doesNotMatch(await cache("/files/site.css"), /immutable/);
});

test("Website: legal notice from the settings, unknown addresses, nothing but reading", async () => {
  for (const path of ["/imprint", "/de/imprint", "/privacy", "/de/privacy"]) assert.match(await (await fetch(base + path)).text(), /Jane &lt;Doe&gt;<br>1 Example Street/);
  assert.equal((await fetch(`${base}/p/something`)).status, 404);
  assert.equal((await fetch(`${base}/files/../server.ts`)).status, 404);
  assert.equal((await fetch(base, { method: "POST" })).status, 405);
  assert.equal((await fetch(`${base}/health`)).status, 200);
});
