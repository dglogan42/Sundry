# Sundry

A personal catalog for rating **anything** — ballpoint pens, incense, Lindt flavours, a bus route.

Write a description and a review, score it 1–10, slam an **SS → D** rank on it, and put it on lists you can share. Letterboxd / Goodreads energy, TierMaker board.

## Run it

No build step. From this folder:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/).

The catalog lives in your browser (`localStorage`). Settings can export/import JSON. Share copies a list into the URL.

## What’s in here

| Path | What |
| --- | --- |
| `index.html` | App shell |
| `css/app.css` | Catalog + SS–D board |
| `js/app.js` | Routes, catalog, board, drag/tap |
| `js/store.js` | localStorage CRUD |
| `js/seed.js` | Demo shelf (Lindt, pens, incense) |
| `js/share.js` | Encode / decode share links |
| `test.html` | In-browser smoke checks |

## Ranks

Two layers, plus extras on one item:

- **Letter** — SS / S / A / B / C / D (the meme board)
- **Score** — 1–10
- **Axes** — Taste, Value, Smear, whatever you name

A list has its own board. The same item can sit in two lists and land on two different rows.

Drag tiles onto a row. On a phone, tap a tile then tap a letter. With a tile selected: `S` `A` `B` `C` `D`, Shift+S for SS.
