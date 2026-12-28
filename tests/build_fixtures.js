#!/usr/bin/env node
/**
 * Macht aus den beiden Pretalx-Feeds schlanke Testdaten: Zeiten, Räume und
 * Tracks bleiben echt, Vortragstitel und Personennamen sind erfunden.
 *
 * Verwendung (von Projektroot, Feeds vorher herunterladen, URLs siehe config.js):
 *   node tests/build_fixtures.js schedule.json widget.json
 */
const fs = require("fs");
const path = require("path");

const [scheduleFile, widgetFile] = process.argv.slice(2);
if (!scheduleFile || !widgetFile) {
  console.error("Aufruf: node tests/build_fixtures.js schedule.json widget.json");
  process.exit(1);
}
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const write = (name, data) =>
  fs.writeFileSync(
    path.join(__dirname, "fixtures", name),
    `${JSON.stringify(data, null, 1)}\n`,
  );
const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]));

// Ersatztexte etwa gleicher Länge, damit die Zeilenumbrüche realistisch bleiben
const NAMES = [
  "Kim Probe", "Noa Muster", "Alex Muster", "Conny Vorlage", "Kim Beispiel",
  "Charlie Vorlage", "Sascha Musterfeld", "Toni Beispielhaus", "Mika Platzhalterin",
  "Luca Beispiel-Muster", "Jona Musterfeld-Probe", "Sascha Beispiel-Vorlage",
  "Charlie Musterfeld (Beispielverein)", "Conny Platzhalter (Institut für Beispiele)",
];
const TITLE_STARTS = [
  "Musterkarten", "Beispieldaten", "Testgeometrien", "Probekacheln", "Demolayer",
  "Übungskoordinaten", "Platzhalterdienste", "Musterstadtmodelle", "Beispielrouten",
  "Testhöhenmodelle",
];
const TITLE_PARTS = [
  "für alle", "im Alltag", "ohne Umwege", "und ihre Tücken", "in der Praxis",
  "mit freier Software", "aus erster Hand", "– ein Erfahrungsbericht",
  "zwischen Theorie und Anwendung", "auf dem Prüfstand", "Schritt für Schritt",
  "in kleinen Kommunen", "bei der Geodatenverarbeitung", "leicht gemacht",
  "im Koordinatenreferenzsystem", "neu gedacht", "am Beispiel Musterstadt",
];

let nameCount = 0;
const fakeName = (name) => {
  const diff = (n) => Math.abs(n.length - name.length);
  const best = Math.min(...NAMES.map(diff));
  const fitting = NAMES.filter((n) => diff(n) <= best + 1);
  nameCount += 1;
  return fitting[nameCount % fitting.length];
};

let titleCount = 0;
const fakeTitle = (title) => {
  titleCount += 1;
  let result = `${TITLE_STARTS[titleCount % TITLE_STARTS.length]} ${titleCount}`;
  const parts = TITLE_PARTS.map((_, i) => TITLE_PARTS[(i + titleCount) % TITLE_PARTS.length]);
  for (;;) {
    const room = title.length - result.length;
    // Den Baustein wählen, der noch passt; der letzte darf knapp überstehen
    const index = parts.findIndex((p) => p.length + 1 <= room + 4);
    if (room < 6 || index < 0) return result;
    result += ` ${parts.splice(index, 1)[0]}`;
  }
};

const schedule = read(scheduleFile);
const conf = schedule.schedule.conference;
write("schedule.json", {
  schedule: {
    version: schedule.schedule.version,
    conference: {
      ...pick(conf, ["acronym", "title", "start", "end", "daysCount", "time_zone_name"]),
      rooms: conf.rooms.map((r) => pick(r, ["name", "description"])),
      days: conf.days.map((day) => ({
        ...pick(day, ["index", "date"]),
        rooms: Object.fromEntries(
          Object.entries(day.rooms).map(([room, talks]) => [
            room,
            talks.map((t) => ({
              ...pick(t, ["id", "date", "start", "duration", "track", "type", "do_not_record"]),
              title: fakeTitle(t.title),
              slug: `${conf.acronym}-${t.id}-beispiel`,
              persons: t.persons.map((p) => ({ name: fakeName(p.name) })),
            })),
          ]),
        ),
      })),
    },
  },
});

const widget = read(widgetFile);
write("widget.json", {
  talks: widget.talks
    .filter((t) => t.slot_type === "break")
    .map((t) => pick(t, ["id", "title", "start", "end", "room", "slot_type"])),
});
