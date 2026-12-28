/**
 * FOSSGIS 2027 (Heidelberg, 9.-13. März): event-spezifische Konfiguration
 * (Track-Kürzel, Pretalx-URL, Zeitfenster, Pausen-Texte, Akzent-Räume,
 * Livestreams, Raum-Kürzel). Wird von index.html vor dem Hauptskript geladen.
 *
 * Tracks und Räume abgeglichen mit Pretalx-Programm Version 0.4. Streaming-URLs
 * für HS1–HS4 sind angenommen (Muster 2026), HS5 und Comm-Räume noch ohne Stream.
 */
window.FossgisFahrplanEventConfig = {
  /**
   * Herkunft der Programmdaten:
   *   "live"  = echtes Programm von Pretalx (scheduleUrl, widgetScheduleUrl)
   *   "dummy" = Testdaten mit erfundenen Titeln und Namen aus tests/fixtures/
   * "dummy" nur zum Ausprobieren, auf main muss "live" stehen.
   */
  dataSource: "live",
  dummyScheduleUrl: "../../tests/fixtures/schedule.json",
  dummyWidgetScheduleUrl: "../../tests/fixtures/widget.json",

  scheduleUrl:
    "https://pretalx.com/fossgis2027/schedule/export/schedule.json",

  /** Pretalx Widget-JSON (Pausen); /v/latest/ liefert stets die aktuelle Version. */
  widgetScheduleUrl:
    "https://pretalx.com/fossgis2027/schedule/v/latest/widgets/schedule.json",

  trackMap: {
    "Grundlagen zu Open-Source-GIS und OpenStreetMap": "OSG",
    "Neuigkeiten und Interessantes aus den Open-Source-Projekten": "NEW",
    OpenStreetMap: "OSM",
    Praxisberichte: "PRA",
    "Umstieg auf Open Source": "UOS",
    "Daten, Datenbanken und Datenprozessierung": "DDD",
    "Routing und Mobilität": "RUM",
    "Barrierefreiheit und Inklusion": "BUI",
    "Raumzeitliche Analysen und Modelle": "RZM",
    "Rasterdaten und Fernerkundung": "RAS",
    "3D, Drohnen, LIDAR, Geo-AR/VR": "3D",
    "Kartographie und Visualisierung": "KUV",
    "Offene Standards, z.B. INSPIRE, OGC": "STA",
    Geodatenmanagement: "GDM",
    "Open Data, Datenschutz und Lizenzen": "LIZ",
    "Ausbildung, Lehre, Open Science": "EDU",
    null: "NAT",
    undefined: "NAT",
  },

  /** `end` ist die letzte enthaltene volle Stunde: end 11 reicht bis 11:59. */
  timeRanges: [
    { start: 9, end: 11, label: "9.00 — 12.00" },
    { start: 12, end: 13, label: "12.00 — 14.00" },
    { start: 14, end: 15, label: "14.00 — 16.00" },
    { start: 16, end: 18, label: "16.00 — 19.00" },
    { start: 19, end: 20, label: "19.00 — 21.00" },
  ],

  breakRoomName: "Alle Räume",
  breakPrefix: "PAU",
  breakTitlePrefix: "Betriebsunterbrechung wegen",

  redRoomsList: ["HS1", "HS2", "HS3", "HS4", "HS5"],

  /**
   * Ab wann der gedruckte Gesamtfahrplan mitgenommen werden darf (Fußtext).
   * Die Konferenz endet Freitag (Tag 4), Samstag ist OSM-Samstag.
   */
  takeAwayDay: 4,
  takeAwayTime: "16:00",

  /** Optionaler Hinweis unter der Raumliste der Legende. */
  roomLegendNote:
    "Anschluss nicht garantiert: HS4 liegt im INF 306, nicht im audiMAX. Bitte Umstiegszeit einplanen.",

  streamingUrlByRoom: {
    HS1: "https://streaming.media.ccc.de/fossgis2027/hs1",
    HS2: "https://streaming.media.ccc.de/fossgis2027/hs2",
    HS3: "https://streaming.media.ccc.de/fossgis2027/hs3",
    HS4: "https://streaming.media.ccc.de/fossgis2027/hs4",
    HS5: "",
    Comm1: "",
    Comm2: "",
    Comm3: "",
    WS1: "",
    WS2: "",
    WS3: "",
    WS4: "",
    OSM1: "",
    OSM2: "",
    OSM3: "",
    OO: "",
    Post: "",
  },

  /** Kürzel für Raumnamen (Fahrplan, Legende, Filter). */
  abbreviateRoom(roomName) {
    if (roomName.startsWith("HS1")) return "HS1";
    if (roomName.startsWith("HS2")) return "HS2";
    if (roomName.startsWith("HS3")) return "HS3";
    if (roomName.startsWith("HS4")) return "HS4";
    if (roomName.startsWith("HS5")) return "HS5";
    if (roomName.startsWith("Comm1")) return "Comm1";
    if (roomName.startsWith("Comm2")) return "Comm2";
    if (roomName.startsWith("Comm3")) return "Comm3";
    if (roomName.startsWith("WS1")) return "WS1";
    if (roomName.startsWith("WS2")) return "WS2";
    if (roomName.startsWith("WS3")) return "WS3";
    if (roomName.startsWith("WS4")) return "WS4";
    if (roomName.startsWith("OSM1")) return "OSM1";
    if (roomName.startsWith("OSM2")) return "OSM2";
    if (roomName.startsWith("OSM3")) return "OSM3";
    if (roomName.includes("Opening OSM")) return "OO";
    if (roomName.toLowerCase().includes("posterausstellung")) return "Post";
    if (roomName.toLowerCase().includes("community sprint")) return "Sprint";
    if (roomName === "Mensa") return "Mensa";
    return "*";
  },
};
