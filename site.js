const $$ = (what, from = document) => [...from.querySelectorAll(what)], root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), night = matchMedia("(prefers-color-scheme: dark)");

/* Light and dark, the same as in the forum: the new look spreads like ink from the button that was pressed */
const looks = $$("[data-look]");
const show = (look) => { if (look === "auto") delete root.dataset.theme; else root.dataset.theme = look; for (const b of looks) b.setAttribute("aria-pressed", String(b.dataset.look === look)); };
const isDark = (look) => look === "dark" || (look === "auto" && night.matches);
/** Pictures of the other look load only when needed. Those on the screen should be there before the ink reaches them. */
const ready = (dark) => {
  const near = $$(dark ? ".on-dark img" : ".on-light img").filter((img) => { const r = img.closest(".pair").getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  for (const img of near) img.loading = "eager";
  return Promise.race([Promise.all(near.map((img) => img.decode().catch(() => {}))), new Promise((done) => setTimeout(done, 600))]);
};
let busy = false;
for (const by of looks) {
  by.addEventListener("pointerenter", () => ready(isDark(by.dataset.look)));
  by.addEventListener("click", async () => {
    if (busy) return;
    const look = by.dataset.look, was = isDark(root.dataset.theme ?? "auto"), will = isDark(look);
    try { if (look === "auto") localStorage.removeItem("look"); else localStorage.setItem("look", look); } catch { /* then only for this page */ }
    if (was === will || calm.matches || !document.startViewTransition) return show(look);
    busy = true;
    await ready(will);
    const r = by.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.2, seed = Math.random() * 7;
    // The edge runs unevenly, and becomes round before it leaves the screen
    const blot = (size, rough) => `polygon(${Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * 2 * Math.PI, d = size * (1 + rough * (Math.sin(2 * a + seed) * 0.4 + Math.sin(5 * a - seed) * 0.4 + Math.sin(9 * a + 2 * seed) * 0.2)); return `${(x + Math.cos(a) * d).toFixed(1)}px ${(y + Math.sin(a) * d).toFixed(1)}px`; }).join()})`;
    root.classList.add("ink");
    const wipe = document.startViewTransition(() => show(look));
    wipe.finished.finally(() => { root.classList.remove("ink"); busy = false; });
    wipe.ready.then(() => root.animate({ clipPath: [blot(0, 0), blot(far * 0.35, 0.16), blot(far, 0.08)] }, { duration: 650, easing: "cubic-bezier(.4, 0, .3, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  });
}
show(root.dataset.theme ?? "auto");
addEventListener("storage", (e) => { if (e.key === "look") show(e.newValue === "light" || e.newValue === "dark" ? e.newValue : "auto"); });

/* Menus are <details> and work without this. Here they close like menus do. */
const menus = $$("header details");
const close = (but) => { for (const m of menus) if (m !== but) m.open = false; };
for (const m of menus) {
  m.addEventListener("toggle", () => { if (m.open) close(m); });
  m.addEventListener("click", (e) => { if (e.target.closest("a")) m.open = false; });
  m.addEventListener("focusout", (e) => { if (e.relatedTarget && !m.contains(e.relatedTarget)) m.open = false; });
}
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("header details")) close(); });
document.addEventListener("keydown", (e) => { const m = e.key === "Escape" && menus.find((x) => x.open); if (m) { m.open = false; m.querySelector("summary").focus(); } });

/* The other language opens at the same part of the page */
for (const a of $$("a[data-lang]")) a.addEventListener("click", () => {
  const here = $$("main section[id]").filter((s) => s.getBoundingClientRect().top < innerHeight / 2).at(-1);
  a.hash = here ? here.id : "";
});

/* Recordings can be stopped: a still picture takes their place. Whoever wants less movement starts with it. */
for (const clip of $$(".clip")) {
  const button = clip.querySelector(".stop");
  let plays = !calm.matches;
  const label = () => { button.dataset.plays = String(plays); button.title = plays ? button.dataset.pause : button.dataset.play; button.setAttribute("aria-label", button.title); };
  button.addEventListener("click", () => {
    plays = !plays;
    for (const img of $$("img", clip)) { img.dataset.moving ??= img.getAttribute("src"); img.src = plays ? img.dataset.moving : img.dataset.still; }
    for (const s of $$("source", clip)) s.remove();
    label();
  });
  label();
}

/* Commands to copy */
if (navigator.clipboard) for (const box of $$(".code")) {
  const b = Object.assign(document.createElement("button"), { type: "button", className: "copy", textContent: box.dataset.copy });
  b.addEventListener("click", () => navigator.clipboard.writeText(box.querySelector("code").textContent).then(() => { b.textContent = box.dataset.copied; setTimeout(() => { b.textContent = box.dataset.copy; }, 1800); }, () => {}));
  box.append(b);
}

/* The heading is deciphered when somebody arrives, as in the forum. Its real letters hold the place, so that no line jumps. */
{
  const h = document.querySelector(".hero h1"), inside = document.referrer.startsWith(location.origin + "/") || performance.getEntriesByType("navigation")[0]?.type !== "navigate";
  if (h && !calm.matches && !inside && scrollY < 50) {
    const text = h.textContent, WIDE = "ABDGHKNRUXabcdeghknopsuvxz023456789#&=+?", THIN = "ijlrtf1!/:;|", view = document.createElement("span"), read = Object.assign(document.createElement("span"), { className: "sr", textContent: text }), cells = [];
    // Words stay in one piece, or lines could break inside them
    for (const part of text.split(/( )/)) {
      if (part === " ") { view.append(" "); continue; }
      const word = document.createElement("span"); word.className = "word";
      for (const ch of part) { const s = document.createElement("span"); s.textContent = ch; word.append(s); cells.push(s); }
      view.append(word);
    }
    view.setAttribute("aria-hidden", "true"); view.className = "decode"; h.replaceChildren(read, view);
    const length = Math.min(1100, 400 + cells.length * 22), start = performance.now(), ends = cells.map((_, i) => (i / cells.length) * (length - 250) + Math.random() * 250);
    let last = 0;
    const step = (now) => {
      const t = now - start;
      if (t > length) { h.textContent = text; return; }
      if (now - last > 30) { last = now; cells.forEach((s, i) => { if (t < ends[i]) { const signs = /[a-zA-Z]/.test(s.textContent) && !/[ijlrtfI]/.test(s.textContent) ? WIDE : THIN; s.dataset.c = signs[Math.floor(Math.random() * signs.length)]; } else delete s.dataset.c; }); }
      requestAnimationFrame(step);
    };
    step(start);
  }
}

/* The measured times count up once, when they come into view */
if (!calm.matches) {
  const seen = new IntersectionObserver((list) => { for (const { isIntersecting, target } of list) if (isIntersecting) {
    seen.unobserve(target);
    const text = target.textContent, [, number, unit] = text.match(/^([\d.,]+)(.*)$/), places = number.split(/[.,]/)[1]?.length ?? 0, sign = number.includes(",") ? "," : ".", end = parseFloat(number.replace(",", ".")), start = performance.now();
    const step = (now) => { const t = Math.min(1, Math.max(0, now - start) / 900); target.textContent = t < 1 ? (end * (1 - (1 - t) ** 3)).toFixed(places).replace(".", sign) + unit : text; if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  } }, { threshold: 1 });
  for (const td of $$(".speed td")) seen.observe(td);
}
