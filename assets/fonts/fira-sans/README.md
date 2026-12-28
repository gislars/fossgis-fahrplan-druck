# Fira Sans

Verwendet von `events/fossgis2026/` und `events/fossgis2027/`.

- Quelle: <https://github.com/google/fonts/tree/main/ofl/firasans>
- Lizenz: SIL Open Font License 1.1, siehe `OFL.txt` (muss bei den Dateien bleiben)
- Verkleinert auf lateinische Zeichen, Satzzeichen und Pfeile. Andere Schriften
  (z. B. Griechisch, Kyrillisch) zeigt der Browser in einer Ersatzschrift.

Neu erzeugen (Python-Pakete `fonttools` und `brotli`), je Schnitt:

```bash
python3 -m fontTools.subset FiraSans-Regular.ttf --unicodes="U+0020-007E,U+00A0-024F,U+0300-0304,U+0306-030C,U+1E00-1EFF,U+2000-206F,U+20AC,U+2116,U+2122,U+2190-2193,U+2212" --layout-features="kern,liga,mark,mkmk,ccmp,locl,tnum" --flavor=woff2 --output-file=FiraSans-Regular.woff2
```
