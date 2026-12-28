# URLs im FOSSGIS-Event (Fahrplan-Druck 2027)

Alle per URL eingebundenen oder referenzierten Ressourcen in `index.html` und `style.css`.

---

## Eingebundene Ressourcen (werden geladen)

### Scripts (lokal)
| Beschreibung | Pfad |
|--------------|------|
| Lucide Icons (nur die genutzten) | `icons.js` |

### Bilder / CSS-Hintergründe (lokal)
| Beschreibung | Pfad |
|--------------|------|
| FOSSGIS-Logo (Header) | `assets/FOSSGIS_Logo_RGB-238-127-0.svg` |

### API / Daten (fetch)
| Beschreibung | URL |
|--------------|-----|
| Fahrplan-JSON (pretalx) | `https://pretalx.com/fossgis2027/schedule/export/schedule.json` |
| Widget-JSON (Pausen) | `https://pretalx.com/fossgis2027/schedule/v/latest/widgets/schedule.json` |

### Bilder (img src, QR-Codes, lokal)
| Beschreibung | Pfad |
|--------------|------|
| QR-Code Fahrplan online (mit lesbarer URL daneben) | `assets/qr-fahrplan_druck_online_2027.svg` |

---

## Links (href, nur Verweise, keine Einbindung)

| Beschreibung | URL |
|--------------|-----|
| Fahrplan-Druck (online) | `https://gislars.github.io/fossgis-fahrplan-druck/events/fossgis2027/` |
| Repo fossgis-fahrplan-druck | `https://github.com/gislars/fossgis-fahrplan-druck` |
| Repo c3-fahrplan-druck (Original) | `https://github.com/felixdivo/c3-fahrplan-druck` |

---

## Lokale Ressourcen (relative Pfade, keine externen URLs)

- `style.css` (Stylesheet)
- `icons.js` (Auszug aus `../../assets/lucide.js`, erzeugt mit `node scripts/build_icons.js`)
- `assets/qr-*.svg` (QR-Code als SVG: Fahrplan-Druck online)
- `../../assets/fonts/fira-sans/*` (Schriftdateien in style.css)

---

*Stand: Erstellt aus dem Code in `events/fossgis2027/`.*
