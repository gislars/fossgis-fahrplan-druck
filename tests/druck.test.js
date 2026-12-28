const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { setup } = require("./helpers");

const env = setup({ before, after, afterEach });
const A0 = [841, 1189];
const A1 = [594, 841];
const PLANS = [
  ["Gesamtplan auf A0", "?no-link-underline=1", A0],
  ["Tag 3 auf A1", "?only-day=3&columns=3&no-link-underline=1", A1],
];

for (const [name, query, paper] of PLANS) {
  test(`${name}: eine Seite, richtige Zeilen, eigene Schrift, Trennlinien`, async () => {
    const page = await env.page();
    await page.open(env.url(query));
    await page.waitFor('document.querySelector(".break-row")');
    const shown = await page.evaluate('document.querySelectorAll(".departure-row").length');
    const { pages, rows, fonts } = await page.print(...paper);
    assert.equal(pages, 1, "passt nicht auf eine Seite");
    assert.equal(rows, shown, "gedruckt wird etwas anderes als angezeigt");
    assert.ok(fonts.some((f) => f.startsWith("FiraSans")), `Schriften im PDF: ${fonts}`);

    await page.cmd("Emulation.setEmulatedMedia", { media: "print" });
    assert.equal(
      await page.evaluate(
        '[...document.querySelectorAll(".departure-row")].every((e) => parseFloat(getComputedStyle(e).borderBottomWidth) > 0)',
      ),
      true,
      "Trennlinien fehlen",
    );
    assert.deepEqual(
      await page.evaluate(
        '[...document.querySelectorAll("button:not(.legend-toggle), .sr-only")].filter((e) => e.getClientRects().length).map((e) => e.className)',
      ),
      [],
      "Bedienelemente sind im Druck sichtbar",
    );
  });
}
