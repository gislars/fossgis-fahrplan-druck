#!/usr/bin/env node
/**
 * Erzeugt events/fossgis2027/icons.js: nur die genutzten Icons aus
 * assets/lucide.js, mit derselben Schnittstelle (lucide.createIcons()).
 *
 * Verwendung (von überall): node scripts/build_icons.js
 * Neues Icon: Namen hier ergänzen und das Skript erneut ausführen.
 */
const fs = require("fs");
const path = require("path");

const NAMES = [
  "beer", "bookmark-plus", "calendar-days", "camera", "check", "coffee",
  "info", "layout-grid", "link-2", "star", "ticket-check", "trash-2", "users",
  "utensils", "video", "video-off", "wine", "wrench", "zap",
];

const root = path.join(__dirname, "..");
const source = path.join(root, "assets/lucide.js");
const target = path.join(root, "events/fossgis2027/icons.js");
const { icons } = require(source);
const version = fs.readFileSync(source, "utf8").match(/lucide v([\d.]+)/)[1];

const pascal = (name) => name.replace(/(^|-)(\w)/g, (m, dash, c) => c.toUpperCase());
const entries = NAMES.map((name) => {
  const icon = icons[pascal(name)];
  if (!icon) throw new Error(`Icon "${name}" gibt es in lucide.js nicht`);
  return `  "${name}": ${JSON.stringify(icon)},`;
});

fs.writeFileSync(
  target,
  `/**
 * Auszug aus lucide v${version} (ISC-Lizenz, https://lucide.dev/license).
 * Erzeugt mit scripts/build_icons.js, nicht von Hand ändern.
 */
(() => {
const ICONS = {
${entries.join("\n")}
};
const SVG = "http://www.w3.org/2000/svg";
const add = (parent, tag, attrs) => {
  const el = document.createElementNS(SVG, tag);
  for (const name in attrs) el.setAttribute(name, attrs[name]);
  if (parent) parent.appendChild(el);
  return el;
};
/** Ersetzt alle <i data-lucide="…"> durch SVG; schon ersetzte bleiben unberührt. */
const createIcons = () => {
  document.querySelectorAll("[data-lucide]:not(svg)").forEach((el) => {
    const name = el.getAttribute("data-lucide");
    if (!ICONS[name]) {
      console.warn(\`Icon "\${name}" fehlt in icons.js, siehe scripts/build_icons.js\`);
      return;
    }
    const svg = add(null, "svg", {
      width: 24, height: 24, viewBox: "0 0 24 24", fill: "none",
      stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round",
      "stroke-linejoin": "round", "data-lucide": name, "aria-hidden": "true",
      class: \`lucide lucide-\${name}\`,
    });
    ICONS[name].forEach(([tag, attrs]) => add(svg, tag, attrs));
    el.replaceWith(svg);
  });
};
window.lucide = { createIcons };
})();
`,
);
console.log(`${NAMES.length} Icons -> ${path.relative(root, target)}`);
