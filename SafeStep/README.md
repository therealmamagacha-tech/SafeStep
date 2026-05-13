# SafeStep

Static community mapping web app focused on women's safety.

## Overview

SafeStep lets users submit and view points on a map:

- `lit`: well-lit area perceived as safer
- `refuge`: refuge/help location
- `alert`: risky area / warning

Data is stored locally in the browser using `localStorage`.

## Tech Stack

- HTML/CSS/JavaScript (Vanilla JS ES6)
- Leaflet.js 1.9.4 via CDN
- CartoDB Light tiles (OpenStreetMap)
- Local persistence: `localStorage` (`STORAGE_KEY = 'safestep_reports'`)

## Project Structure

- `index.html`: page structure, modals, CDN imports
- `styles.css`: design system and component styles
- `app.js`: app logic (map, CRUD, filters, UI)
- `manifest.webmanifest`: PWA configuration
- `sw.js`: service worker
- `icons/`: application icons

## Run Locally

From the project root:

```bash
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Deployment

The project can be deployed as-is to any static hosting provider:

- GitHub Pages
- Netlify
- Vercel (static mode)

## Important Conventions

### Report Types

Types are defined in `TYPE_META` in `app.js` and must stay consistent with:

- marker and badge CSS classes
- legends
- HTML filters (`data-filter`)

Report schema:

```js
{ id, timestamp, type, name, desc, hours, lat, lng }
```

### Critical CSS Rule

The following rule is required for modals:

```css
[hidden] { display: none !important; }
```

### DOM Safety

User text must be escaped before HTML insertion (via `escapeHTML()`).

### Official Color Palette

All colors must go through `:root` CSS variables.

- `--carmine: #bf1a2f`
- `--electric-rose: #f00699`
- `--ocean-twilight: #454e9e`
- `--sea-green: #018e42`
- `--gold: #f7d002`

Required semantic mapping:

- safe -> green (`--sea-green`)
- alert -> yellow (`--gold`)
- danger -> red (`--carmine`)

## License

Define according to your choice (for example: MIT).