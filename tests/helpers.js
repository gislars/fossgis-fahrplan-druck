/**
 * Testhilfen ohne Fremdpakete: kleiner Webserver für das Projekt und eine
 * dünne Schicht über dem DevTools-Protokoll von Chromium/Chrome.
 */
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const EVENT = "events/fossgis2027";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const readFixture = (name) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8"));

/** Konfiguration des Events, wie der Browser sie sieht. */
const loadConfig = () => {
  const context = { window: {} };
  vm.runInNewContext(
    fs.readFileSync(path.join(ROOT, EVENT, "config.js"), "utf8"),
    context,
  );
  return context.window.FossgisFahrplanEventConfig;
};

/**
 * Liefert das Projekt aus, config.js steht dabei immer auf Testdaten.
 * `state` lässt sich während eines Tests ändern:
 *   down: Verbindungen sofort abbrechen, schedule/widget: Inhalt der Feeds
 */
const startServer = async () => {
  const state = {
    down: false,
    schedule: readFixture("schedule.json"),
    widget: readFixture("widget.json"),
  };
  const config = fs
    .readFileSync(path.join(ROOT, EVENT, "config.js"), "utf8")
    .replace(/dataSource: "\w+"/, 'dataSource: "dummy"');
  const server = http.createServer((req, res) => {
    if (state.down) return req.socket.destroy();
    const url = decodeURIComponent(req.url.split("?")[0]);
    if (url.startsWith("/tests/fixtures/")) {
      const body = url.includes("widget") ? state.widget : state.schedule;
      res.writeHead(200, { "content-type": TYPES[".json"] });
      return res.end(JSON.stringify(body));
    }
    const file = path.join(ROOT, url.endsWith("/") ? `${url}index.html` : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    const body = url.endsWith(`${EVENT}/config.js`) ? config : fs.readFileSync(file);
    res.writeHead(200, {
      "content-type": TYPES[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(body);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return {
    state,
    url: `http://127.0.0.1:${server.address().port}/${EVENT}/`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
};

const findBrowser = () => {
  const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
  const dirs = (process.env.PATH || "").split(path.delimiter);
  const found = [
    process.env.CHROME_PATH,
    ...names.flatMap((n) => dirs.map((d) => path.join(d, n))),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((p) => p && fs.existsSync(p));
  if (!found) throw new Error("Kein Chrome/Chromium gefunden, bitte CHROME_PATH setzen");
  return found;
};

const startBrowser = async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fahrplan-test-"));
  const child = spawn(
    findBrowser(),
    [
      "--headless=new",
      "--no-first-run",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      // Container auf GitHub; geladen werden nur die eigenen Dateien
      ...(process.env.CI ? ["--no-sandbox"] : []),
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  // Auch bei einem Abbruch keinen Browser zurücklassen
  process.once("exit", () => child.kill());
  process.once("SIGTERM", () => process.exit(1));
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 150 && !fs.existsSync(portFile); i += 1) await sleep(100);
  await sleep(100);
  const [port, wsPath] = fs.readFileSync(portFile, "utf8").trim().split("\n");
  const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("Keine Verbindung zum Browser"));
  });

  let lastId = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    const call = pending.get(msg.id);
    if (!call) return;
    pending.delete(msg.id);
    if (msg.error) call.reject(new Error(`${call.method}: ${msg.error.message}`));
    else call.resolve(msg.result);
  };
  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      lastId += 1;
      pending.set(lastId, { resolve, reject, method });
      ws.send(JSON.stringify({ id: lastId, method, params, sessionId }));
    });

  /**
   * Öffnet eine Seite mit eigenem, leerem Speicher.
   * `now`: Uhrzeit, die die Seite sieht (ISO). `touch`: Handy statt Rechner.
   */
  const newPage = async ({ width = 1400, height = 900, touch = false, now } = {}) => {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", {
      url: "about:blank",
      browserContextId,
    });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cmd = (method, params) => send(method, params, sessionId);
    await cmd("Page.enable");

    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await cmd("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (exceptionDetails)
        throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    const waitFor = async (expression, timeout = 10000) => {
      const end = Date.now() + timeout;
      for (;;) {
        // Während einer Navigation kann der Ausdruck kurz scheitern
        // oder, etwa bei einem Promise, nie antworten
        const value = await Promise.race([
          evaluate(expression).catch(() => false),
          sleep(Math.max(0, end - Date.now())),
        ]);
        if (value) return value;
        if (Date.now() > end) throw new Error(`Zeit abgelaufen: ${expression}`);
        await sleep(50);
      }
    };
    const setViewport = async (w, h, isTouch) => {
      await cmd("Emulation.setDeviceMetricsOverride", {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: isTouch,
      });
      await cmd("Emulation.setTouchEmulationEnabled", {
        enabled: isTouch,
        maxTouchPoints: isTouch ? 5 : 1,
      });
    };
    await setViewport(width, height, touch);

    await cmd("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        window.__errors = [];
        addEventListener("error", (e) => __errors.push(e.message));
        addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason)));
        const warn = console.warn;
        console.warn = (...a) => { __errors.push(a.join(" ")); warn(...a); };
        ${
          now
            ? `const RealDate = Date, shift = RealDate.parse(${JSON.stringify(now)}) - RealDate.now();
        Date = class extends RealDate {
          constructor(...a) { a.length ? super(...a) : super(RealDate.now() + shift); }
          static now() { return RealDate.now() + shift; }
        };`
            : ""
        }`,
    });

    return {
      cmd,
      evaluate,
      waitFor,
      /** Lädt eine Adresse und wartet, bis `ready` zutrifft (Standard: Programm da). */
      open: async (url, ready = 'document.querySelector(".departure-row, .no-data")') => {
        // Umweg, damit auch reine #-Änderungen neu laden
        await cmd("Page.navigate", { url: "about:blank" });
        await cmd("Page.navigate", { url });
        await waitFor(`document.readyState === "complete" && !!(${ready})`);
        await evaluate("document.fonts.ready.then(() => true)");
      },
      /** Druckt als PDF; liefert Seitenzahl und Anzahl der gedruckten Zeilen. */
      print: async (widthMm, heightMm) => {
        await evaluate(`addEventListener("beforeprint", () => {
          window.__printedRows = document.querySelectorAll(".departure-row").length;
        }, { once: true })`);
        const { data } = await cmd("Page.printToPDF", {
          paperWidth: widthMm / 25.4,
          paperHeight: heightMm / 25.4,
          printBackground: true,
          marginTop: 0,
          marginBottom: 0,
          marginLeft: 0,
          marginRight: 0,
        });
        const pdf = Buffer.from(data, "base64").toString("latin1");
        return {
          pages: (pdf.match(/\/Type\s*\/Page\b(?!s)/g) || []).length,
          rows: await evaluate("window.__printedRows"),
          fonts: [...new Set(pdf.match(/\/FontName\s*\/[A-Z]{6}\+[\w-]+/g) || [])].map((f) =>
            f.split("+")[1],
          ),
        };
      },
      close: () => send("Target.disposeBrowserContext", { browserContextId }),
    };
  };

  return {
    newPage,
    close: async () => {
      const gone = new Promise((r) => child.once("exit", r));
      await send("Browser.close").catch(() => {});
      await Promise.race([gone, sleep(3000)]);
      child.kill();
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
};

/** Startet Server und Browser für eine Testdatei und räumt danach auf. */
const setup = ({ before, after, afterEach }) => {
  const env = { pages: [] };
  before(async () => {
    env.server = await startServer();
    env.browser = await startBrowser();
  });
  afterEach(async () => {
    await Promise.all(env.pages.splice(0).map((p) => p.close()));
    Object.assign(env.server.state, {
      down: false,
      schedule: readFixture("schedule.json"),
      widget: readFixture("widget.json"),
    });
  });
  after(async () => {
    await env.browser?.close();
    env.server?.close();
  });
  env.page = async (options) => {
    const page = await env.browser.newPage(options);
    env.pages.push(page);
    return page;
  };
  env.url = (query = "") => env.server.url + query;
  return env;
};

const allTalks = (schedule) =>
  schedule.schedule.conference.days.flatMap((day) =>
    Object.entries(day.rooms).flatMap(([room, talks]) =>
      talks.map((talk) => ({ ...talk, room, day: day.index })),
    ),
  );

module.exports = { setup, loadConfig, readFixture, allTalks };
