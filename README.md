# Sang Bulan — Crescent Tactics ☾

![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/fahrimoh004-stack/best-turn-based-tactics-game-01/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/fahrimoh004-stack/best-turn-based-tactics-game-01/reward.svg)

A turn-based tactics game built for the [make.fun](https://make.fun) bounty
**[Make the best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)**.

Lead the Crescent Guard — five moon-cat heroes (Moon Knight ⚔, Star Archer ➶,
Tide Mage ✦, Lantern Medic ✚, Comet Lancer ♞) — across six moonlit
battlefields against the Eclipse Court: umbral wolves, thorn stingers, void
hexers, eclipse brutes, and finally the Eclipse Warden ♛.

## How to play

- Each round your heroes act first, in any order: **move + one action** each.
- Click a hero → **blue tiles** are movement (forest ♣ and hills ▲ cost 2).
  Then **red tiles** are attack range.
- Click a foe to preview **damage, hit %, crit and counterattack** — click
  again (or press Enter) to strike. No surprises: the preview is the roll.
- **Terrain matters:** forest and ember rocks give cover, high ground gives
  +hit/+damage, rivers and ruined walls block movement, bridges cross
  rivers, and the moon shrine ☾ heals whoever holds it.
- **Abilities (Q)** cool down for 3 rounds: Crescent Cleave, Volley of Stars,
  Lunar Nova, Dawn Lantern (heal), Comet Charge.
- The enemy AI hunts wounded heroes, keeps ranged foes at distance, and
  prefers cover and high ground. The boss blasts your nearest hero every
  third round — spread out!
- Win a mission to unlock the next and choose a **moon blessing**
  (+HP, +attack, or +movement for the whole party). Par rounds earn stars.

## Controls

| Input | Action |
|---|---|
| Mouse / touch | Select hero, move, preview & confirm attacks, buttons |
| Arrow keys / A·S·D | Move the cursor |
| Enter / Space | Select / confirm |
| Esc | Cancel preview, ability, or selection |
| Tab | Next ready hero |
| Q | Special ability |
| W | Wait |
| E | End turn |
| R | Restart mission |
| H | Help |
| M | Mute |

## Run it

Static files, no build step, no network: open `game/index.html`, or

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/config.js` — board, terrain rules, class definitions
- `game/src/maps.js` — the six-mission campaign
- `game/src/units.js` — heroes, foes, initiative order
- `game/src/pathfinding.js` — Dijkstra movement, ranges, threat tiles
- `game/src/combat.js` — hit/damage preview, counters, healing, abilities
- `game/src/ai.js` — enemy decision scoring
- `game/src/render.js` — battlefield, silhouettes, HUD, all screens
- `game/src/input.js` — mouse, touch, keyboard
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/rng.js` — seeded RNG (same seed, same battle)
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover` etc.)
- `vendor/makefun-game.ts` — make.fun's dossier library, unmodified

MIT licensed. Made with ☾ for make.fun.
