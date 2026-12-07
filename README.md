# EMBERLIGHT — The Keeper's Last Night: relight a dead lighthouse before the Meridian hits the rocks, an NPC keeper who remembers your deeds, 3 collectible memory echoes, a 7-item use-and-combine inventory, a 10-minute ship timer, 3 re-readable painted scenes and a journal that tracks every clue

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Tiannuryadins/makefun-best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Tiannuryadins/makefun-best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

An original point-and-click adventure for the [Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000) bounty on make.fun.

## The game

Wren, granddaughter of lighthouse keeper Maro, rows in at dusk. The great lamp has gone dark and the supply ship **Meridian** is due before the tide turns. Relight the lamp — **oil, then a wick, then a spark of flint, in that order** — before the ship reaches the rocks. Every scene is painted in code; nothing is loaded from the network.

## The systems (all visible in the screenshots)

- **A keeper who remembers** — Maro's dialogue changes with what you have done: he begs for his spectacles, then reads his logbook and teaches you the lamp's order, then weeps over his late wife Ana's locket when you return it. He remembers the chest, the lamp, and you.
- **Three memory echoes** — the gull on the dock, Ana's portrait, and the locket each replay a moment the lighthouse itself remembers. Collect all three for the full ending; the journal tracks them.
- **Inventory you use and combine** — seven items (rope, lamp oil, rusty key, spectacles, brass wick, flint striker, Ana's locket). Fish the tide-pool key out with the rope, oil the lamp, fit the wick, strike the flint — and light the cottage hearth along the way.
- **A ship that will not wait** — the Meridian's distance and a 10-minute clock sit in the HUD; run out and she turns back into the fog. You keep everything you carry and try again.
- **Three re-readable scenes** — the dock at dusk, the keeper's cottage, the lamp room ninety steps up — with 14 hotspots, a walking heroine with a red scarf, cursor hints, hotspot labels, and a context-sensitive hint system (H) that always knows your next step.
- **A journal that tracks the case** — objectives, clues from the signpost and the logbook, memories found, items carried (J to open).

## How to play

`node serve.ts`, then open http://localhost:8080. Click the world to walk. Click an item in the pack, then a hotspot, to use it. Click Maro to talk. J journal, H hint, M mute, Esc deselect.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and loop; `game/src/world.js` — the rules (clicks, items, Maro's memory, the lamp puzzle); `game/src/data.js` — items, scenes, hotspots, dialogue, memories; `game/src/render.js` — all the painting; `game/src/input.js` — pointer and keyboard; `game/src/state.js` — state, flags and inventory; `game/src/audio.js` — synthesised sounds; `game/src/shots.js` — the four staged screenshot scenes; `game/src/config.js`, `game/src/random.js` — constants and the seeded RNG.
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored `vendor/makefun-game.ts`).
- `shots.json` — the four screenshot scenes (`?shot=dock|cottage|lamp|ending`).
