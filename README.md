# makefun-best-turn-based-tactics-game-20261213-1600

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wayangprint/makefun-best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wayangprint/makefun-best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — a turn-based tactics campaign for make.fun's
[best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) bounty ($100).

Lead four heroes — Knight, Archer, Mage, Cleric — through five grid battles against
goblins, orc brutes, cultists, wraiths and the Emberlord. Every hero moves and acts once
per turn; forest gives cover, hills extend ranged attacks, water and rock block the way.
Abilities (Shield Slam stun, Piercing Shot, Fireball area blast, Radiant Heal), counterattacks,
critical hits, enemy AI that seeks cover and focus-fires the wounded, XP and level-ups that
carry between battles. All art is drawn in code; all sound is a WebAudio synth.
No network, no libraries, no build step.

## Play it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Click a hero, then a blue tile to move and a red foe to strike. Ability / Wait / End Turn
are in the side panel.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page and side panel
- `game/src/game.js` — battles, movement, combat, enemy AI, rendering
- `game/src/data.js` — classes, foes, terrain maps, campaign
- `game/src/audio.js` — WebAudio sound effects
- `main.ts`, `vendor/makefun-game.ts` — kit hand-in program and dossier library
- `screenshots/` — real renders of the game
