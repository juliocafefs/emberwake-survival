[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/juliocafefs/emberwake-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/juliocafefs/emberwake-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberwake — Isle of the Hollow Wolves

An original 2D survival game that runs offline in a desktop browser from
static files. You wash ashore on a small island with a stick, an empty
stomach and one warning: when the light dies, the Hollow Wolves come out
of the treeline.

**Gather** wood, stone and berries by day. **Build** campfires, torches and
walls before dusk. **Cook** wolf meat over your own fire, eat, heal, and
still be standing at dawn. Every night is hungrier than the last.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
file server). No network request is made; everything the game loads lives
under `game/`.

- **WASD / arrow keys** — move
- **Mouse** — aim
- **Space or left click** — swing your stick (chop, mine, fight)
- **E** — gather from the nearest bush, tree or rock
- **1 / 2 / 3** — choose what to build: campfire, torch, wall
- **F** — place the chosen build in front of you
- **C** — cook meat at a campfire
- **Q** — eat (berries first, then a cooked feast)
- **Enter** — start / restart

Health and hunger are always on screen, with a day clock that shows the
sun going down. Campfire light heals you and holds the wolves at bay;
walls block them outright. Survive as many days as you can.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with
  the vendored make.fun library.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.
- `game/` — the game itself: `index.html` plus ES modules under `src/`,
  one job each (world generation, the survivor, the wolves, built
  structures, rendering and light, the HUD, sound, input, screenshots).

## Screenshots

The shots in `screenshots/` are real renders of this game's own code in a
browser, staged through the game's own `?shot=` scenes (see
`game/src/shots.js`): the camp in golden afternoon light, a night attack
held off by firelight, a morning's gathering, and a third dawn.

Built for the make.fun bounty "Make the best survival game"
(best-survival-game-20261130-2200) as @nahdya-yp1.
