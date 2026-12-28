const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { setup, loadConfig, readFixture, allTalks } = require("./helpers");

const env = setup({ before, after, afterEach });
const config = loadConfig();
const talks = allTalks(readFixture("schedule.json"));
const ROWS = 'document.querySelectorAll(".departure-row:not(.break-row)").length';

test("config.js steht auf echten Programmdaten", () => {
  assert.equal(config.dataSource, "live", "vor dem Veröffentlichen auf \"live\" umstellen");
});

test("Gesamtplan zeigt alle Termine und Pausen ohne Fehler", async () => {
  const page = await env.page();
  await page.open(env.url());
  await page.waitFor('document.querySelector(".break-row")');
  assert.equal(await page.evaluate(ROWS), talks.length);
  assert.equal(
    await page.evaluate('document.querySelectorAll("i[data-lucide]").length'),
    0,
    "Icon fehlt in icons.js, siehe scripts/build_icons.js",
  );
  const numbers = await page.evaluate(
    '[...document.querySelectorAll(".departure-row:not(.break-row) .train-num")].map((e) => e.textContent)',
  );
  assert.equal(new Set(numbers).size, talks.length, "Zugnummern sind nicht eindeutig");
  assert.deepEqual(await page.evaluate("__errors"), []);
});

test("Tagesansicht zeigt auch Termine vor dem ersten Zeitblock", async () => {
  const day = env.server.state.schedule.schedule.conference.days[1];
  const talk = Object.values(day.rooms)[0][0];
  Object.assign(talk, { start: "07:30", date: `${day.date}T07:30:00+01:00` });
  const page = await env.page();
  await page.open(env.url("?only-day=2"));
  assert.equal(await page.evaluate(ROWS), talks.filter((t) => t.day === 2).length);
  assert.match(await page.evaluate('document.querySelector(".departure-row").textContent'), /07:30/);
});

test("Jeder Filter zeigt genau seine Termine und die passende Legende", async () => {
  const page = await env.page();
  await page.open(env.url());
  const links = await page.evaluate(
    '[...document.querySelectorAll(".legend-table a")].map((a) => a.getAttribute("href").split("?")[1])',
  );
  assert.ok(links.length > 20, `nur ${links.length} Filter gefunden`);
  for (const link of links) {
    const [key, value] = [...new URLSearchParams(link)][0];
    const expected = talks.filter((t) =>
      key === "only-track"
        ? config.trackMap[t.track] === value
        : config.abbreviateRoom(t.room) === value,
    ).length;
    assert.ok(expected > 0, `${link} führt ins Leere`);
    await page.open(env.url(`?${link}`));
    assert.equal(await page.evaluate(ROWS), expected, link);

    // Die Legende nennt genau die Tracks und Räume, die noch zu sehen sind
    const { legend, rows } = await page.evaluate(`(() => {
      const codes = (list) => [...new Set(list)].sort().join(" ");
      return {
        legend: codes([...document.querySelectorAll(".legend-table a")]
          .filter((a) => a.getClientRects().length).map((a) => a.textContent)),
        rows: codes([...document.querySelectorAll(".departure-row")].flatMap((r) =>
          [r.querySelector(".train-prefix").textContent, r.querySelector(".row-number").dataset.room])
          .filter((code) => [...document.querySelectorAll(".legend-table a")].some((a) => a.textContent === code))),
      };
    })()`);
    assert.equal(legend, rows, `Legende bei ${link}`);
  }
});

test("Feed-Texte werden nie als HTML ausgeführt", async () => {
  const evil = '"><img src=x onerror="window.__hacked=1"><script>window.__hacked=1</script>';
  const { schedule, widget } = env.server.state;
  const { days } = schedule.schedule.conference;
  const talk = Object.values(days[1].rooms)[0][0];
  Object.assign(talk, { title: evil, slug: evil, type: evil, track: evil });
  talk.persons = [{ name: evil }];
  days[1].rooms[`Raum ${evil}`] = [{ ...talk, id: 999999 }];
  schedule.schedule.conference.rooms.push({ name: `Raum ${evil}`, description: evil });
  schedule.schedule.conference.title = evil;
  schedule.schedule.version = evil;
  widget.talks[0].title = { "de-formal": evil };

  // Am und nach dem Konferenztag kommen Videolinks mit Titel und Slug dazu
  for (const now of ["2027-03-10T10:10:00+01:00", "2027-03-12T10:00:00+01:00"]) {
    const page = await env.page({ now });
    for (const query of ["", "?only-day=2", "?columns=mobile"]) {
      await page.open(env.url(query));
      await page.waitFor('document.querySelector(".break-row")');
      assert.equal(await page.evaluate('document.querySelectorAll("img[src=x]").length'), 0);
      assert.equal(await page.evaluate("window.__hacked === undefined"), true);
      assert.ok(
        await page.evaluate(
          `[...document.querySelectorAll(".destination")].some((e) => e.textContent === ${JSON.stringify(evil)})`,
        ),
        "Titel soll als Text sichtbar sein",
      );
    }
  }
});
