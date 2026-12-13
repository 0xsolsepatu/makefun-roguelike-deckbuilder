# EMBERFALL — The Last Lantern

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0xsolsepatu/makefun-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0xsolsepatu/makefun-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Entry for the make.fun bounty **"Make the best roguelike deckbuilder game"**:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

The sea rose. The dark learned to climb. You are the last keeper of a drowned
lighthouse, and your deck of ember-cards is the only light left. Climb 12
floors of branching rooms — battles, elites, rest fires, shops, strange
events — build a deck around stacking **Burn**, and face **THE EXTINGUISHER**
at the top. The run ends there, one way or another.

## Play

Static files, no build step, no network:

- Serve `game/` with any static server and open `game/index.html`, or
- run `node serve.ts` and open http://localhost:8080 in desktop Chrome.

Keyboard + mouse: click a card, then click its target. Keys `1`–`9` select a
card, `E` ends the turn, `Esc` cancels/closes. Enemy **intents** show the
exact next move before it lands — plan around them or perish informed.

## What's inside

- **40 original cards** across starter/common/uncommon/rare, every one
  upgradeable, built from small composable verbs (damage, Block, draw,
  Energy, Burn, Vulnerable, Weak, Strength, Powers, Exhaust).
- **Burn engine**: stack Burn, double it with Inferno Pact, detonate it with
  Backdraft, convert it to Block with Second Wind.
- **8 relics, 4 potions, gold, a shop** (buy cards/relic/potion, pay to
  forget a card), **rest fires** (heal or smith), and **choice events**.
- **9 original enemies** (inline-SVG silhouettes) with readable intent cycles,
  2 elites, and a 6-move boss.
- **Branching 12-floor map**, seeded runs (`?seed=N`), synthesized WebAudio
  sound, damage floaters, card hover/selection physics, screen shake.
- Screenshots in `screenshots/` are real renders of the game
  (`?shot=combat|map|reward|boss&seed=7` stages those exact scenes).

## Structure

- `game/index.html` — page + all styling
- `game/src/data-cards.js` — card, relic and potion catalogue
- `game/src/data-enemies.js` — enemy roster and intent cycles
- `game/src/engine.js` — pure rules: RNG, map generation, combat, rewards
- `game/src/render.js` — DOM rendering and original enemy SVG art
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/main.js` — input, screen flow, screenshot scenes
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` via the kit's `vendor/makefun-game.ts` (unchanged)

MIT licensed. Original idea, names, art and sounds.
