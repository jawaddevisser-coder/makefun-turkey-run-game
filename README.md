# Gobble Dash — The Great Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jawaddevisser-coder/makefun-turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jawaddevisser-coder/makefun-turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Tom the turkey is on the Thanksgiving menu tonight — and he disagrees.
**Gobble Dash** is a complete, original 2D canvas escape game that runs
offline from its own static files in a desktop browser.

## How to play

- **SPACE / CLICK** — jump over fences, hay bales, ground knives and ovens
- **DOWN / S** — duck, and hide inside a haystack while Farmer Gus searches
- **P** — pause · **M** — sound on/off · **R** — restart

Run from the farmyard, through the barn, into the kitchen, and out the
forest gate. Grab corn for points, don't stumble — every stumble lets
Farmer Gus close in, and if he catches you, you're dinner. Three lives,
three stages, one very determined farmer who chases, searches the
haystacks and corners you when you slip.

## What is inside

- `game/` — the whole game, no build step, no network: `index.html` plus
  ES modules under `src/` (config, seeded RNG, synthesized WebAudio
  sounds, input, turkey, farmer AI, world/stages, rendering/HUD).
  All art is drawn with canvas paths in an autumn comic palette.
- `screenshots/` — 4 real renders of this game's own code in a browser:
  title screen, farmyard run, kitchen stage, and the escaped end screen.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`).
- Sounds are synthesized live with WebAudio — no audio files, no downloads.

## Play it locally

Serve `game/` with any static server and open `index.html`, for example:

```sh
node serve-dev.mjs   # serves game/ on http://localhost:8080
```

Build the hand-in output:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entry for the [turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01)
on make.fun.
