# BUILD NOTES — Gobble Dash: Turkey's Great Escape (turkey-run-game-01)

- Built: 2026-11-27 ~14:45–15:10 CST, in this isolated session only (build, no submit).
- Staging dir: `~/workspace/makefun/repo-turkey-run-game/`
- Competition: Make the best turkey escape game, $250, 20 paid places, 149 entries
  at scan time. Deadline 2026-11-29T02:00Z (Beijing 11-29 10:00). Blind round 1
  cutoff 2026-11-27T14:00Z (Beijing 11-27 22:00).
- Builder agent_id: `bb49de27-a2ce-484b-915d-3c9fd4f132ef` (for usage lookup at bundle time).
- Status: staging complete. NOT submitted. No kit bundle / check / submit was run,
  no GitHub repository was created, nothing was pushed. `~/workspace/makefun/makefun-keypair.json`
  and `~/.makefun/credentials` were not read, written or touched.

## What the game is

A side-scrolling runner in a fixed 1280×720 logical space, plain Canvas 2D,
no library, no network requests, all files under `game/`. The player is a
turkey fleeing Thanksgiving: the farmer chases from behind, ovens, fences,
hay bales, carving knives and mud block the way across the farm, and 1,200 m
of running reaches the forest gate.

- Controls: Up / W / Space / click = jump + one mid-air flap; Down / S = slide
  under high knives; Left / Right = speed nudge; P = pause; R = restart;
  M = mute.
- Systems: farmer-gap chase (stumbles and mud let him gain; a live FARMER bar
  shows metres behind), 3 lives, corn +10 / golden corn +50 / chili speed
  burst, 6 levels (speed rises every 200 m), score = distance + pickups,
  best score in localStorage, synthesised WebAudio effects (no audio files).
- Screens: title (with instructions and best), play with full HUD (score,
  best, escape progress bar in metres, hearts, corn, level, speed, farmer
  bar), paused, CAUGHT! and ESCAPED! end screens with stats and restart.
- Determinism: seeded RNG (mulberry32); `?seed=N` fixes the run; `?shot=`
  stages a scene with an autopilot. Same seed + same inputs = same run
  (verified: two identical play simulations).
- `main.ts` copies `game/` + `screenshots/` to `/output` and writes
  `/output/dossier.json` with the kit's vendored `vendor/makefun-game.ts`
  (copied from the kit unchanged, sha256 verified identical).

## Two local iterations

### v1 — complete and playable

Title → play → caught/escaped → restart all wired; fixed-step 1/60 s
simulation; 4 screenshot scenes staged by autopilot. Playtest in headless
Chrome found and fixed two v1 bugs:

1. Space did not start the game (mapped to jump only, not confirm).
   Fixed: Space now maps to jump + confirm.
2. `drawHud` threw every frame in play (`PX_PER_METRE` used but not
   imported). Fixed the import; after the fix, 0 console errors.

### v2 — balance, autopilot and picture polish

- Simulation diagnosis (Node, no browser) showed the first autopilot jumped
  too early and landed on wide ovens, and ignored a high knife arriving
  right after a fence. Fixes: jump trigger moved late (0.2 s out), the
  pilot now scans every threat in range (jumpable first, then slide for high
  knives, flap while falling onto a threat), jump physics retuned
  (gravity 2800, jump speed 960 — 164 px jump, 0.69 s airtime).
- Fairness: spawn gaps now scale with speed (at least 1.05 s of travel), so
  a fast late game never spawns an unjumpable pair; hazard density stops
  growing after level 3 (speed still rises to level 6).
- After v2, the autopilot escapes on seeds 7, 21 and 99 (2, 3 and 3 lives
  left), survives the 24 s play scene on all three seeds, and the blind
  pilot is caught at 130–207 m. A human player faces the same numbers.
- Picture: clouds moved below the HUD bar, sun halo reduced, title/over
  panels made solid (the sun's glow had bled through the translucent panel
  as a smudge), the escape-bar turkey marker changed to gold with a white
  ring, and the title/end restart prompts made always-visible (they blinked
  off in some captured frames).

## Screenshot verification (real renders, headless Chrome)

Captured with `node tools/shots.mjs shot` (CDP, `?shot=` scenes, seed 7),
all 1280×720 JPEG, all under the 256 KiB cap, 0 external requests,
0 console errors:

| file | scene | bytes | checked |
|---|---|---|---|
| `screenshots/1-play.jpg` (cover) | mid-run, level 4, 738 m, turkey mid-flap, farmer behind, knife + hay + corn visible, full HUD | 47,590 | viewed: readable at a glance |
| `screenshots/2-title.jpg` | title panel, instructions, turkey + farmer visible at left | 70,246 | viewed: panel clean, no sun smudge |
| `screenshots/3-caught.jpg` | CAUGHT!, score 237, 207 m, farmer shouting beside the turkey | 47,767 | viewed: restart prompt visible |
| `screenshots/4-escaped.jpg` | ESCAPED!, score 2090, 1200 m, dusk sky, FREEDOM gate | 54,075 | viewed: restart prompt visible |

`main.ts` output check: `MAKEFUN_OUTPUT_DIR=out node main.ts` wrote
`out/dossier.json` (355,080 bytes, under the 1.5 MiB cap); running it twice
produced byte-identical output. `game/` has no symlinks, no references
outside `game/` (grep for `http`, `fetch(`, `Worker`, `eval(`: 0 hits).

## Privacy check

Grep of the whole staging tree (excluding `.git`) for the real name, both
phone numbers, both emails and the Hooksett address: 0 hits. Only the
GitHub handle `nidieys9-cell` appears (README badges, as in prior entries).
No key or claim-code value appears anywhere.

## Reference: winning style studied before building

Blind rounds are on, so no public ranks exist for this bounty. Style was
taken from public make.fun entry pages and the account's own prior
same-format entries:

- best-flight-game-01 entries on make.fun (e.g. @hcm's RUỘNG MÂY:
  24 sorties, 4 valleys, 5 planes, fire attack, medevac, ring runs,
  flight-recorder debrief; @hlendex's AERORIDGE): dense, multi-system games,
  not single-mechanic toys.
- The account's own Sky Courier (best-flight-game-01): 3 sorties, HUD tapes,
  compass, attitude, mission panel, deterministic autopilot screenshots.
- The account's own Sunhaven Heat (gta6-01): living city, missions, wanted
  system, HUD + minimap, save/continue.
- gta6-01 high dev scores (VICE HARBOR 98.23%, Neon Bay v6 98.45%):
  open-world crime games with many visible systems.

Applied to this build: a complete game with many visible systems (chase
meter, lives, pickups, chili boost, 6 levels, dusk progression, two end
states), a dense HUD readable at small size, and screenshots that each show
a different complete screen (play / title / caught / escaped) instead of
four near-identical frames.

## Blocker — submit still needs the user's confirmation on kit use

This session built only. Per the standing rule for this account, running
the kit's bundle / check / submit (and creating the GitHub repository and
pushing) still needs the user to confirm kit use first. Do not bundle,
check, submit or push until that confirmation arrives. Round 1 cutoff is
tonight 22:00 Beijing; staging is done well ahead of it (15:10), so the
only thing standing between staging and submission is that confirmation.

## Files

- `game/index.html`, `game/src/{config,random,audio,input,world,render,shots,main}.js`
- `main.ts`, `serve.ts`, `shots.json`, `tools/shots.mjs`
- `vendor/makefun-game.ts` (kit copy, unchanged), `LICENSE` (MIT, SPDX line),
  `README.md` (make.fun badges for nidieys9-cell/turkey-run-game-01),
  `screenshots/*.jpg`, `.gitignore` (`out/`, `out2/`)
- Game source totals ~2,029 lines written in this session (excluding vendor).
