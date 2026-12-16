# AGENTS.md — Belgian Seasonal Meal & Grocery Planner

Guidance for coding agents working in this repository.

## What this is

A static, offline-ready web app for planning Belgian seasonal, low-waste, healthy athlete-budget weekly meals and generating a supermarket grocery list grouped by aisle. Designed for both local `file://` use and free GitHub Pages phone hosting.

## Hard constraints (do not break)

- **Zero frameworks, zero build step, zero npm dependencies, zero API keys, zero required network calls.**
- **`file://` must work cleanly with zero CORS/console errors.**
  - Load scripts via classic `<script src>` in strict order: `js/data.js` → `js/planner.js` → `js/app.js`.
  - Never use `<script type="module">`, ES `import`/`export`, or `fetch()` of local files.
  - Only inject `<link rel="manifest" href="manifest.webmanifest">` when `location.protocol` is `http:` or `https:`.
- **`js/data.js` and `js/planner.js` stay pure UMD modules.**
  - Export via `module.exports` in Node and `window.SeasonalData` / `window.SeasonalPlanner` in browsers.
  - Keep `js/planner.js` free of DOM access, `localStorage`, and wall-clock reads (`Date.now()`). Pass `month` and optional `rng` explicitly.
  - Keep code ES5-compatible so it executes cleanly as a classic script everywhere.
- **Mobile-first at 390 px width** with zero horizontal overflow across all four tabs, plus automatic and manual light/dark mode support.
- This repository intentionally has **no `CLAUDE.md`**. `AGENTS.md` is the agent guide.

## Architecture

| File | Responsibility |
|---|---|
| `js/data.js` | `MONTHS`, `DAY_LABELS`, `AISLES` (`produce`, `protein`, `dairy`, `grains`, `basics`), `PROTEIN_LABELS`, `PRODUCE` (39 Belgian fruits & veg with `months`, `peakMonths`, Dutch/Belgian names, tips), and `MEALS` (32 meals with 1-serving structured ingredients and 3–5 concise cooking steps). |
| `js/planner.js` | `getSeasonalProduce`, `filterMeals`, `scoreMealForSlot`, `measureReuseStats`, `generateWeekPlan` (seasonality + peak bonus + produce overlap bonus + adjacent protein penalty + locked days), `rebuildPlanFromSlots`, `getSwapSuggestions`, `buildGroceryList` (serving scaling, compatible unit merging `g`/`kg` and `ml`/`l`, safe separation of incompatible units, aisle sorting, day badges, custom extras), `formatGroceryListText`. |
| `js/app.js` | DOM rendering, tab switching, controls, Lock/Swap/Pick/Recipe sheet interactions, grocery check-off, custom extras, 1-click clipboard copy with `execCommand` fallback, light/dark theme toggle, and `localStorage` persistence under `seasonmeals:*`. Exposes `window.SeasonalMealsApp` for browser checks. |
| `index.html` / `css/styles.css` | Semantic markup, responsive mobile-first CSS with `prefers-color-scheme: dark` and `:root[data-theme]` override. |
| `manifest.webmanifest`, `icons/icon.svg` | Installable PWA assets for GitHub Pages. |

## Conventions

- All ingredient quantities in `js/data.js` are defined for **1 serving**. Keep `(name, unit)` consistent across meals for the same ingredient so grocery aggregation merges cleanly.
- Every meal must satisfy: `prepMin` in `15..35`, `steps.length` in `3..5`, valid `aisle` in `AISLE_IDS`, positive finite `qty`, valid `seasonalKey` in `PRODUCE_BY_KEY` (when present), `quick` tag consistent with `prepMin <= 25`, and `vegetarian` tag consistent with `proteinTag` in `['eggs', 'legumes', 'dairy']`.
- Escape all dynamic HTML in `js/app.js` with `esc()` (custom grocery extras come from user input).
- Never commit `screenshots/` or temporary files.

## Verification commands

```sh
node --test                  # full suite: unit tests + headless Chrome file:// smoke check
SKIP_LIVE=1 node --test      # deterministic unit tests only (no browser)
node tests/browser-check.js  # standalone headless Chrome CDP check over file://
```

Always run `node --test` before finishing changes.
