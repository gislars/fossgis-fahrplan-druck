/**
 * Service Worker: hält eine Kopie der Seite vor, damit sich der Fahrplan auch
 * ohne Netz öffnen lässt. Die Programmdaten sichert index.html in localStorage,
 * Anfragen an Pretalx laufen hier unverändert durch.
 *
 * Grundsatz: immer zuerst das Netz, die Kopie nur als Rückfall. Änderungen an
 * der Seite kommen deshalb ohne Versionsnummer an.
 *
 * Abschalten: Datei NICHT löschen, sondern Inhalt ersetzen durch
 *   self.addEventListener("install", () => self.skipWaiting());
 *   self.addEventListener("activate", () => self.registration.unregister());
 */

// Pro Event-Ordner ein eigener Cache (alle Seiten teilen sich eine Domain)
const CACHE = `fahrplan:${new URL(self.registration.scope).pathname}`;
const PAGE = "./";
const FILES = [
  PAGE,
  "style.css",
  "config.js",
  "../../assets/lucide.js",
  "../../assets/fonts/fira-sans/FiraSans-Regular.woff2",
  "../../assets/fonts/fira-sans/FiraSans-Italic.woff2",
  "../../assets/fonts/fira-sans/FiraSans-Bold.woff2",
  "../../assets/fonts/fira-sans/FiraSans-BoldItalic.woff2",
  "assets/FOSSGIS_Logo_RGB-238-127-0.svg",
  "assets/qr-fahrplan_druck_online_2027.svg",
];

/** So lange auf eine Antwort warten, bevor die Kopie gezeigt wird. */
const NETWORK_TIMEOUT_MS = 4000;
/** Danach darf die Antwort noch die Kopie auffrischen, irgendwann ist Schluss. */
const ABORT_MS = 30000;
/** Nach einem Ausfall kurz direkt die Kopie nehmen, statt je Datei neu zu warten. */
const PREFER_CACHE_MS = 10000;
let preferCacheUntil = 0;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

const respond = async (event, cacheKey) => {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(cacheKey);
  if (cached && Date.now() < preferCacheUntil) return cached;

  // Hängende Anfragen beenden, sonst belegen sie die Verbindungen zum Server
  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), ABORT_MS);
  const network = fetch(event.request, {
    signal: controller.signal,
  }).then(async (res) => {
    if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
    if (res.ok) await cache.put(cacheKey, res.clone());
    return res;
  });
  // Auch eine verspätete Antwort soll die Kopie noch auffrischen
  event.waitUntil(
    network.catch(() => {}).finally(() => clearTimeout(abortTimer)),
  );
  if (!cached) return network;

  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Zeitüberschreitung")),
      NETWORK_TIMEOUT_MS,
    );
  });
  try {
    return await Promise.race([network, timeout]);
  } catch {
    preferCacheUntil = Date.now() + PREFER_CACHE_MS;
    return cached;
  } finally {
    clearTimeout(timer);
  }
};

const FILE_URLS = new Set(FILES.map((f) => new URL(f, self.location).href));
const PAGE_URL = new URL(PAGE, self.location).href;

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  // „/“ und „/index.html“ sind dieselbe Seite, Filter stehen nur in der URL
  const key = url.href.replace(/\/index\.html$/, "/");
  if (event.request.mode === "navigate" ? key === PAGE_URL : FILE_URLS.has(key))
    event.respondWith(respond(event, key));
});
