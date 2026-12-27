# Gxdly

A personal phone app: tasks, habits, gratitude, focus blocks, training, timers and breathing.
It installs from the browser, works offline, and keeps all data on the phone.

## Run

| Command | What it does |
|---|---|
| `npm install` | Installs the tools |
| `npm run dev` | Starts the app with live reload |
| `npm run check` | Checks types and runs the tests |
| `npm run build` | Builds the app into `dist/` |

## Install on an iPhone

1. Open the app's address in Safari.
2. Tap Share, then Add to Home Screen.
3. Always open Gxdly from its icon: the installed app keeps its own data, apart from Safari's.

## Put it online

    npm run deploy

Checks, builds, then publishes `dist/` on the `gh-pages` branch. GitHub Pages serves it at
https://nsdlasagesse.github.io/gxdly/. Commit first: the published version is named after the last commit.

An update downloads in the background and shows at the next opening.
You > Settings and backup says "Ready without internet" once the whole app is on the phone.

`npm run serve` serves `dist/` on this computer only, at http://127.0.0.1:4318.

## Code map

- `src/lib/`: rules and data, no interface. `routines.ts` holds the workouts and their targets.
- `src/lib/defaults.ts`: first habits and texts. Public, so personal text goes in the app, never here.
- `src/lib/blueprint.ts`: the Mindset & life blueprint sections, in the small markup of `richtext.ts`. Public too.
- `src/ui/`: icons and shared parts.
- `src/lib/nav.ts`: way back, kept scroll and slides. Use its `go` and `goBack`, never `history` directly.
- `src/screens/`: one file per area.
- `src/styles/`: tokens and page frame, shared parts, screens, motion.
- `public/sw.js`: offline cache. `vite.config.ts` fills in its file list at build time.

XP, records, achievements and leagues are computed from the logs, never stored.
To change the saved data, edit `types.ts` and `schema.ts` together, and add a test.

Credits: see [CREDITS.md](CREDITS.md).
