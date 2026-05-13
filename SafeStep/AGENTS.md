# SafeStep — Instructions pour agents IA

Application web statique de cartographie communautaire pour la sécurité des femmes. Aucun framework, aucun bundler, aucun backend.

## Stack technique

| Rôle | Technologie |
|------|-------------|
| Carte | [Leaflet.js 1.9.4](https://leafletjs.com/) via CDN |
| Tuiles | CartoDB Light (OpenStreetMap, sans clé API) |
| Polices | Google Fonts (Inter + Playfair Display) |
| Persistance | `localStorage` uniquement (`STORAGE_KEY = 'safestep_reports'`) |
| Langage | Vanilla JS ES6 (`'use strict'`) |

## Structure des fichiers

```
index.html   ← structure HTML + chargement CDN + modales
styles.css   ← design system complet (variables CSS, composants)
app.js       ← toute la logique (carte, CRUD, sidebar, modales)
```

Pas de `package.json`, pas de build step. Pour lancer :
```
python -m http.server 8080
```
Puis ouvrir `http://localhost:8080`.

## Conventions importantes

### Types de signalement (immuables)
Les trois types sont définis dans `TYPE_META` dans `app.js`. Toute modification doit rester cohérente entre `TYPE_META`, les classes CSS (`marker-*`, `legend-dot.*`, `popup-badge.*`, `report-item-badge.*`) et les filtres HTML (`data-filter`).

### Schéma d'un signalement
```js
{ id, timestamp, type, name, desc, hours, lat, lng }
// type ∈ { 'lit', 'refuge', 'alert' }
```

### CSS — règle critique
`[hidden] { display: none !important; }` dans le reset est indispensable : les modales utilisent l'attribut HTML `hidden` et non une classe. Ne pas supprimer cette règle.

### Sécurité
Tout texte utilisateur est échappé via `escapeHTML()` avant insertion dans le DOM. Maintenir ce comportement pour tout nouveau contenu dynamique.

### Variables CSS
Toutes les couleurs et espacements passent par les custom properties définies en haut de `styles.css` (`:root`). Ne pas coder les couleurs en dur.

### Palette officielle (obligatoire)
La palette projet est:

- `--carmine: #bf1a2f`
- `--electric-rose: #f00699`
- `--ocean-twilight: #454e9e`
- `--sea-green: #018e42`
- `--gold: #f7d002`

Mapping semantique a respecter partout:

- `safe` (zones sures) -> vert (`--sea-green`)
- `alert` (avertissement) -> jaune (`--gold`)
- `danger` (zones a eviter) -> rouge (`--carmine`)

Interdiction d'ajouter des couleurs hardcodees dans `app.js` ou dans les composants CSS hors variables `:root`.

### Instructions agent instructeur
Quand un agent modifie le design system:

1. Verifier que toute nouvelle couleur passe par une variable CSS dans `:root`.
2. Refuser tout code qui inverse les semantiques (`safe=vert`, `alert=jaune`, `danger=rouge`).
3. Pour les elements dynamiques JS (templates HTML dans `app.js`), utiliser `var(--...)` dans les styles inline si necessaire.
4. Lors d'ajout de type de signalement, mettre a jour ensemble `TYPE_META`, styles de badges, styles de marqueurs, legendes et filtres.

## Points d'extension courants

- **Ajouter un type** → modifier `TYPE_META`, ajouter les classes CSS correspondantes, ajouter un `data-filter` chip dans `index.html`.
- **Changer la ville par défaut** → modifier `center: [lat, lng]` dans `L.map()` dans `app.js`.
- **Persistance distante** → remplacer `loadReports()` / `saveReports()` par des appels fetch.
