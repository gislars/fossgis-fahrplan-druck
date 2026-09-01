# URLs im FOSSGIS-Event (Fahrplan-Druck 2027)

Alle per URL eingebundenen oder referenzierten Ressourcen in `index.html` und `style.css`.

---

## Eingebundene Ressourcen (werden geladen)

### Scripts (lokal)
| Beschreibung | Pfad |
|--------------|------|
| Lucide Icons (UMD) | `../../assets/lucide.js` |

### Bilder / CSS-Hintergründe (lokal)
| Beschreibung | Pfad |
|--------------|------|
| FOSSGIS-Logo (Header) | `assets/FOSSGIS_Logo_white.svg` |

### API / Daten (fetch)
| Beschreibung | URL |
|--------------|-----|
| Fahrplan-JSON (pretalx) | `https://pretalx.com/fossgis2027/schedule/export/schedule.json` |
| Widget-JSON (Pausen) | `https://pretalx.com/fossgis2027/schedule/v/latest/widgets/schedule.json` |

### Bilder (img src, QR-Codes, lokal)
| Beschreibung | Pfad |
|--------------|------|
| QR-Code bahnhof.de | `assets/qr-bahnhof_de.svg` |
| QR-Code Online-Fahrplan (pretalx) | `assets/qr-fahrplan_pretalx_2027.svg` |
| QR-Code Fahrplan-Druck (online) | `assets/qr-fahrplan_druck_online_2027.svg` |
| QR-Code FOSSGIS Mastodon | `assets/qr-fossgis-mastodon.svg` |

---

## Links (href, nur Verweise, keine Einbindung)

| Beschreibung | URL |
|--------------|-----|
| bahnhof.de (Heidelberg Hbf) | `https://www.bahnhof.de/heidelberg-hbf/abfahrt` |
| Online-Fahrplan (pretalx) | `https://pretalx.com/fossgis2027/schedule/` |
| Fahrplan-Druck (online) | `https://gislars.github.io/fossgis-fahrplan-druck/events/fossgis2027/` |
| FOSSGIS Mastodon | `https://mastodon.online/@FOSSGISeV` |
| Repo fossgis-fahrplan-druck | `https://github.com/gislars/fossgis-fahrplan-druck` |
| Repo c3-fahrplan-druck (Original) | `https://github.com/felixdivo/c3-fahrplan-druck` |

---

## Lokale Ressourcen (relative Pfade, keine externen URLs)

- `style.css` (Stylesheet)
- `../../assets/lucide.js` (Lucide Icons, UMD-Build im Repo)
- `assets/qr-*.svg` (QR-Codes als SVG: bahnhof.de, pretalx, Fahrplan-Druck, FOSSGIS Mastodon)
- `fonts/*` (Schriftdateien in style.css)

---

*Stand: Erstellt aus dem Code in `events/fossgis2027/`.*
