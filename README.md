[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/nidieys9-cell/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/nidieys9-cell/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Dash — Turkey's Great Escape

An original turkey escape game that plays offline in a desktop browser from
static files — no build step, no network requests, no libraries. You are a
turkey on Thanksgiving morning. The farmer is coming, the oven is already
hot, and the carving knife is in the air. Outrun him for 1,200 m across the
farm to the forest gate and you are free.

## Play

Serve `game/` with any static file server and open `index.html` in desktop
Chrome, or from this repository root:

```
node serve.ts        # then open http://localhost:8080
```

## What's in the game

- **A chase with teeth** — the farmer runs behind you, gaining on every
  stumble and every muddy step. A live "FARMER" bar shows how many metres
  stand between you and dinner; get too close and he shouts at you.
- **Jump, flap and slide** — jump fences, hay bales and ovens; flap once
  mid-air to clear the wide ones; slide under high carving knives, jump
  the low ones. Mud slows you down, and he gains.
- **Food is fuel** — corn +10, golden corn +50, chili peppers give a burst
  of speed. Corn arcs over the obstacles you have to jump.
- **A farm that turns to dusk** — the sky deepens from autumn orange to
  purple as you run, past the barn, pumpkins, fences and haystacks, until
  the forest gate. Six levels: the farmer speeds up every 200 m.
- **HUD & screens** — score, best, escape progress bar (metres to the
  gate), lives, corn, level and speed; a title screen, a pause screen,
  and two end screens: CAUGHT! and ESCAPED!, each with stats and restart.
- **Sound, synthesised** — jump, corn, chili, stumble, level-up, win and
  lose are plain WebAudio tones. No audio files. M mutes.
- **Deterministic** — a seeded run (`?seed=N`); the same seed and the same
  inputs always play the same run, so the screenshots are repeatable.

## Controls

- **↑ / W / Space / click** — jump, and flap once in the air
- **↓ / S** — slide under high knives
- **← / →** — speed up / slow down a little
- **P** — pause, **R** — restart, **M** — sound on / off

## Screenshots

`?shot=title|play|caught|escaped&seed=7` stages that scene with a
deterministic autopilot and sets `window.__shotReady`. They are real renders
of the game's own code, captured in a headless browser in-session:
`node tools/shots.mjs shot`.

## Layout

- `game/index.html` — page shell, loads the modules
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded PRNG
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — the run: physics, spawns, collisions, the farmer
- `game/src/render.js` — canvas drawing: farm, turkey, farmer, HUD, screens
- `game/src/shots.js` — deterministic screenshot scenes + autopilot
- `game/src/main.js` — boot, fixed-step loop, screens
- `tools/shots.mjs` — headless-Chrome screenshot + playtest harness
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
