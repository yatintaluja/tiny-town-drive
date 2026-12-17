# Tiny Town Drive

[![CI](https://github.com/yatintaluja/tiny-town-drive/actions/workflows/ci.yml/badge.svg)](https://github.com/yatintaluja/tiny-town-drive/actions/workflows/ci.yml)

A kid-safe 3D driving game built on a real city's street layout taken from
OpenStreetMap. A small software 3D renderer on a canvas: driving physics, traffic,
weather, day and night, stunts, a garage, missions and Indian radio stations. Play money
only: no violence, no ads, no chat, no real payments, nothing to buy with real money.

## Why it was built

So a young child can play a driving game on their own, with the same feel as the games
they ask for, and nothing in it that a parent has to police: no ads, no chat, no
strangers, no real payments, no violence.

The map is the real street layout of one Indian city, so the railway station, the bus
stand, the hospital and the Grand Trunk Road in the game are the ones on the map. The
weather is driven by that city's live air quality, so a haze day in the game is a haze
day outside.

## Run it locally

You need Node 20 or newer.

```bash
git clone <repo-url> tiny-town-drive
cd tiny-town-drive
npm install
npm run build
npx serve build -l 8000      # any static server works
```

Open <http://localhost:8000>. Serve it over http instead of opening `index.html` from
disk: the game fetches live weather and air-quality data and keeps saves in
localStorage, and both are restricted on `file://`.

`build/` in this repo is the compiled page from the last build, so you can also serve it
straight after cloning without installing anything. `npm run build` regenerates it.

## Develop

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5173, reloads on save
npm run build      # production build into build/
npm run preview    # serve the production build on http://localhost:8000
npm run typecheck  # tsc --noEmit over src/
```

## What is in this repo

| Path | What it is |
| --- | --- |
| `index.html` | The page Vite builds from. |
| `vite.config.ts` | Build config: React plugin, relative asset paths, output into `build/`. |
| `src/main.tsx` | Mounts the app into the page. |
| `src/host/` | The page chrome (card, header, groups, numbered list, closing) and the localStorage hook, written for this repo. No private packages. |
| `src/game.ts` | The game engine: driving physics, traffic, weather, day/night, camera, stunts, radio, save codes |
| `src/citymap.ts` | Map geometry derived from OpenStreetMap for the city the game is set in, projected to game units |
| `src/streets.ts` | Street name index over the map data |
| `src/App.tsx` | The UI layer: menus, garage, shop, missions, settings, save/load |
| `src/style.css` | Styles for the game UI |
| `build/` | The compiled page, produced by `npm run build` (`index.html`, `app.js`, `app.css`). This is what runs. |
| `tests/` | A browser smoke test and the manual checklist used between versions |

The only dependencies are React, React DOM, Vite, the Vite React plugin and TypeScript.
Nothing here is installed from a private registry, and nothing needs a credential.

## Using the engine on its own

`src/game.ts` is plain TypeScript. It imports nothing outside this repo except
`./citymap` and `./streets`, and it exports:

```ts
startGame(canvas: HTMLCanvasElement, input: Input, opts: Opts): GameHandle
drawStaticMap(canvas, cxw, cyw, scale, me, target, routePts, homes, parked)
project(lat, lon)   // lat/lon to game units
```

`startGame` owns the canvas and runs its own loop; you supply the input state and the
options and get back a handle with `snapshot()`, `teleport()`, `toggleFly()` and the
rest. A minimal mount is a `<canvas>`, a `requestAnimationFrame`-free call to
`startGame`, and your own menu around it.

## Type checking and CI

```bash
npm install
npm run typecheck
npm run build
```

`.github/workflows/ci.yml` runs the install, the type check and the build on every push
and pull request to `main`.

## Features

Driving with a touch joystick, thumb camera or the arrow keys; chase, hood and far
cameras; 14 vehicles from a bicycle and auto rickshaws up to a supercar and an F1 car,
all bought with play money; a garage, a shop and XP levels; jobs with several legs,
reward money, par times and chase jobs (railway station to bus stand fares, deliveries);
getting out and walking; Indian clothes for the driver (kurta, salwar, sherwani, lehenga,
sari, pagdi, topi, jootis); an airfield with a flyable plane and a sightseeing tour;
weather (sun, rain, winter haze, wind) and night with stars; a haze slider driven by the
city's live air quality; flyovers and underpasses; Indian radio stations streamed from
radio-browser.info with a built-in fallback station; and manual save codes.

## Shipping a new build

Every build writes a new bundle name (`drive9.js`, `drive10.js`, ...) and `build/index.html`
points at the new one. Deleting the superseded files from this repository does not remove
them from the live site: the Pages project keeps serving whatever path was last uploaded, so
`drive7.js` kept answering with the old bundle, real place names included, after it was
deleted here. When a bundle is superseded, overwrite the old path with clean content or put
a redirect on it, then open the live URL for that old path and confirm it no longer serves
the old bytes. Deleting from the repo is housekeeping, not a deploy.

`npm run build` must be reproducible: two builds of the same source are byte-identical, and
`scripts/repro.mjs` checks that. The name gate (`node scripts/names-gate.mjs src build`) hashes
every one-, two- and three-word sequence in the sources and the bundle and compares it with
`tests/name-hashes.json`, which holds hashes only, never the names themselves. A real place or
person name anywhere in the tree fails it.

## Known issues

- **Radio on iOS**: some streams fail with `NotSupportedError`. The game then tries the
  next station and reports which one failed. This is a codec limit of the browser, not a
  bug you can fix in the game.
- **Auto-drive** can stall in tight turns.
- **Frame rate** dips on older phones at high quality. Settings > Quality > low fixes it.
- **Saves**: in some iOS contexts the page cannot use localStorage, so the game falls
  back to save codes. The code box is in Settings.

## Credits

- Map data: (c) OpenStreetMap contributors, ODbL. Simplified for the game.
- Photos in the world: Wikimedia Commons, CC BY-SA, credited inside the game.
- Weather and air quality: Open-Meteo, modelled data, not an official monitor.
- Everything else, including the renderer and the game code: original work.

## Licence

MIT, see [LICENSE](LICENSE).
