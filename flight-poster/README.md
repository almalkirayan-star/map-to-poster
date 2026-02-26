# ✈️ Flight Path Poster

> **Standalone project** — this app is completely independent of `map-to-poster`.

Generate stunning, printable travel maps by entering your flight routes as IATA pairs (e.g. `JFK → LHR`). Routes are rendered as glowing arcs on an interactive globe or flat world map.

---

## Getting Started

```bash
cd flight-poster
npm install
npm run dev        # → http://localhost:5173
npm run build      # production build → dist/
```

---

## Features

- **Interactive globe** — drag to rotate, auto-centers on your flights
- **Flat map** — Natural Earth projection
- **7,911 airports** bundled (instant IATA lookup, no network required)
- **Glowing arcs** — 4-layer Canvas 2D glow using `shadowBlur` + `screen` blend mode
- **6 themes** — Deep Space · Neon Night · Golden Routes · Arctic White · Blueprint · Sunset Voyage
- **Star field + atmosphere** halo on dark themes
- **Stats overlay** — title, flight count, km flown, countries visited
- **High-res PNG export** — direct canvas export at any resolution (1080px → poster size)
- **Paste import** — drop multiple `JFK → LHR` lines at once

---

## Project Structure

```
flight-poster/
├── index.html              # App shell
├── main.js                 # Entry: init, globe drag, export
├── style.css               # Tailwind + custom CSS
├── vite.config.js
├── package.json
├── public/
│   └── world-110m.json     # Natural Earth TopoJSON (110m resolution)
└── src/
    ├── state.js            # Observer state store (localStorage persistence)
    ├── themes.js           # 6 visual themes
    ├── airports.js         # 7,911-airport IATA database + great-circle math
    ├── export.js           # canvas.toBlob() PNG export
    ├── render/
    │   ├── canvas.js       # Render orchestrator
    │   ├── globe.js        # Orthographic projection renderer
    │   ├── flat.js         # Natural Earth flat renderer
    │   └── effects.js      # Glow arcs, stars, atmosphere, overlay
    └── ui/
        ├── form.js         # Sidebar controls
        └── flight-list.js  # Flight input + IATA autocomplete
```

---

## Stack

| | |
|---|---|
| Bundler | Vite 5 |
| Language | Vanilla JS (ES Modules) |
| Styling | Tailwind CSS 3 + custom CSS |
| Geography | D3-geo · TopoJSON |
| Rendering | Canvas 2D API |
| Fonts | Google Fonts |

No Leaflet, no MapLibre, no html2canvas — pure D3 + Canvas.
