const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { setup } = require("./helpers");

const env = setup({ before, after, afterEach });
const PHONE = { width: 375, height: 812, touch: true };
const IS_MOBILE = 'document.body.classList.contains("mobile-columns")';
const click = (selector, index = 0) =>
  `document.querySelectorAll(${JSON.stringify(selector)})[${index}].click()`;

test("Favoriten bleiben gespeichert und lassen sich teilen", async () => {
  const phone = await env.page(PHONE);
  await phone.open(env.url("?columns=mobile&only-day=2"));
  await phone.evaluate("navigator.share = async (d) => { window.__shared = d.url; }");
  await phone.evaluate(click(".fav-toggle", 0));
  await phone.evaluate(click(".fav-toggle", 3));
  await phone.evaluate(click("#toolbar-share-link"));
  const shared = await phone.waitFor("window.__shared");
  await phone.open(env.url());
  assert.equal(
    await phone.evaluate('document.querySelectorAll(".fav-toggle[aria-pressed=true]").length'),
    2,
  );

  const desktop = await env.page();
  await desktop.open(shared);
  assert.equal(await desktop.evaluate(IS_MOBILE), false, "Link erzwingt die Handyansicht");
  assert.equal(await desktop.evaluate('document.querySelectorAll(".departure-row").length'), 2);
});

test("„Jetzt“ und Pausenzeiten stimmen unabhängig von der Gerätezeitzone", async () => {
  const breakTimes = [];
  for (const timezoneId of ["Europe/Berlin", "America/New_York"]) {
    const page = await env.page({ ...PHONE, now: "2027-03-10T14:20:00+01:00" });
    await page.cmd("Emulation.setTimezoneOverride", { timezoneId });
    await page.cmd("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    await page.open(env.url());
    await page.waitFor('document.querySelector(".break-row")');
    breakTimes.push(
      await page.evaluate(
        '[...document.querySelectorAll(".break-row .time")].map((e) => e.textContent.match(/\\d\\d:\\d\\d/)[0]).join()',
      ),
    );
    await page.evaluate(click("#mobile-jetzt-btn"));
    const row = await page.evaluate(`(() => {
      const head = document.querySelector(".schedule-mobile-sticky-head").getBoundingClientRect().bottom;
      const row = document.activeElement;
      return { time: row.querySelector(".time-text").textContent, top: row.getBoundingClientRect().top - head };
    })()`);
    assert.equal(row.time, "14:15", timezoneId);
    assert.ok(row.top >= 0 && row.top < 200, `Zeile verdeckt oder weit weg: ${row.top}`);
  }
  assert.equal(breakTimes[0], breakTimes[1], "Pausen verschieben sich mit der Gerätezeitzone");
});

test("Screenreader: Struktur da, alles Bedienbare hat einen Namen", async () => {
  const page = await env.page({ ...PHONE, now: "2027-03-10T09:00:00+01:00" });
  await page.open(env.url("?only-day=2"));
  await page.cmd("Accessibility.enable");
  const { nodes } = await page.cmd("Accessibility.getFullAXTree");
  const items = nodes
    .filter((n) => !n.ignored)
    .map((n) => ({ role: n.role?.value, name: (n.name?.value || "").trim() }));
  const count = (role) => items.filter((i) => i.role === role).length;
  assert.equal(count("main"), 1);
  assert.equal(count("listitem"), await page.evaluate('document.querySelectorAll(".departure-row").length'));
  assert.deepEqual(
    items.filter((i) => ["button", "link", "heading", "image"].includes(i.role) && !i.name),
    [],
  );
  assert.deepEqual(
    await page.evaluate(`[...document.querySelectorAll(".fav-toggle")].filter((e) =>
      e.getAttribute("aria-label") !== "Favorit: " + e.closest(".departure-row").querySelector(".destination").textContent.trim()
    ).map((e) => e.getAttribute("aria-label"))`),
    [],
    "Stern nennt seinen Vortrag nicht",
  );
});
