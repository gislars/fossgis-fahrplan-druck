const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { setup } = require("./helpers");

const env = setup({ before, after, afterEach });
const ROWS = 'document.querySelectorAll(".departure-row").length';
const NOTICE = 'document.querySelector("#schedule-feed-notice").textContent';

test("Ohne Netz erscheint der gespeicherte Fahrplan", async () => {
  const page = await env.page();
  await page.open(env.url());
  await page.waitFor('document.querySelector(".break-row")');
  const rows = await page.evaluate(ROWS);
  // Schlägt fehl, wenn eine Datei aus der Liste FILES in sw.js nicht existiert
  await page.waitFor("navigator.serviceWorker.ready.then(() => !!navigator.serviceWorker.controller)");

  env.server.state.down = true;
  await page.open(env.url());
  assert.equal(await page.evaluate(ROWS), rows);
  assert.match(await page.waitFor(NOTICE), /gespeicherten Stand/);
  assert.equal(
    await page.evaluate('[...document.fonts].some((f) => f.family.includes("Fira") && f.status === "loaded")'),
    true,
    "Schrift fehlt offline",
  );
  assert.equal(await page.evaluate('document.querySelectorAll("i[data-lucide]").length'), 0);
});
