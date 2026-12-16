# Seasonal Meals BE — Belgian Seasonal Meal & Grocery Planner

Plan healthy, athlete-friendly weekly meals around **what is actually in season in Belgium**, reuse produce across the week to cut food waste and grocery bills, and tick items off by supermarket aisle on your phone in Colruyt, Delhaize, Aldi, or Lidl.

- **12-month Belgian seasonal produce calendar** with English + Dutch/Belgian names (e.g. *Chicory (witloof)*, *Leek (prei)*, *Celeriac (knolselder)*, *Asparagus (asperges)*, *Strawberries (aardbeien)*) and **Peak / Budget-friendly** highlights.
- **32 realistic 15–35 min athlete-budget meals** built from everyday Belgian supermarket staples.
- **Smart low-waste weekly generator** that prioritises in-season & peak produce, actively rewards ingredient reuse across days, avoids consecutive identical proteins, and respects locked favourites and dietary filters.
- **Supermarket grocery list** grouped by aisle, scaled for 1–4 servings, with produce day badges (`Mon, Thu`), persistent check-off, custom extras, and 1-click plain-text copy.
- **Zero frameworks, zero build step, zero API keys, zero network dependencies.** Works offline and directly over `file://`.

## Use it

### Open locally

Double-click `index.html` or open it in any modern browser (`file://` works with zero CORS errors). All scripts use classic `<script src>` tags, and `manifest.webmanifest` is only linked over `http:`/`https:`.

Optional local server (for testing the PWA manifest):

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

### Free hosting on GitHub Pages (phone home-screen app)

1. Create a GitHub repository and push this folder to `main`:
   ```sh
   git remote add origin git@github.com:<you>/seasonal-meals.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages → Build and deployment**, set **Source: Deploy from a branch**, pick **Branch: `main` / `(root)`**, and click **Save**.
3. Wait ~1 minute and open `https://<you>.github.io/seasonal-meals/` on your phone.
4. Add it to your home screen for full-screen supermarket use:
   - **iPhone (Safari):** Share → **Add to Home Screen**.
   - **Android (Chrome):** ⋮ menu → **Add to Home screen** / **Install app**.

## Sections

| Tab | What it does |
|---|---|
| **Plan** | Pick month, days (`3`–`7`), servings (`1`–`4`), and filter (*All / Veg / ≤25m / High-P*). Tap **Generate Week** for a seasonal low-waste plan. Lock favourites, 1-tap **Swap**, **Pick…** from ranked alternatives, or open scaled **Recipe** steps. |
| **Groceries** | Merged & scaled ingredients sorted into **Produce**, **Protein (Meat / Fish / Plant)**, **Dairy & Eggs**, **Grains & Pantry**, and **Herbs & Basics**. Produce shows day badges (`Mon, Thu`) and **Peak** pills. Add custom extras, tick items off, **Clear checked**, or **Copy list**. |
| **Season** | Belgium's produce calendar for the selected month, highlighting **Peak & Budget-Friendly** picks first with practical storage tips and links to matching meals. |
| **Recipes** | Search all 32 meals by name, protein, or ingredient, filter to in-season only, view scaled steps, or assign directly to any day in your week. |

All plans, preferences, checked items, custom extras, and light/dark theme choice are saved locally in your browser's `localStorage` (`seasonmeals:*`).

## Testing & Development

No `npm install` needed (Node ≥ 22 stdlib only):

```sh
node --test                  # unit tests + headless Chrome file:// smoke check
SKIP_LIVE=1 node --test      # deterministic unit tests only
node tests/browser-check.js  # standalone headless Chrome CDP check
```

Project layout:

```
index.html            app markup; loads js/data.js → js/planner.js → js/app.js
css/styles.css        mobile-first responsive styles, light + dark mode
js/data.js            12-month Belgian produce calendar & 32 athlete meals (UMD)
js/planner.js         pure weekly generator, swap ranker & grocery aggregator (UMD)
js/app.js             DOM rendering, localStorage persistence & clipboard copy
manifest.webmanifest  PWA manifest (loaded over http/https only)
icons/icon.svg        app icon
tests/                node:test unit suite + headless Chrome CDP check
```
