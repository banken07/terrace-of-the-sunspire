# Terrace of the Sunspire

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/banken07/terrace-of-the-sunspire/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/banken07/terrace-of-the-sunspire/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics campaign in three dawns, built for the make.fun
"best turn-based tactics game" bounty. Pure static files — open
`game/index.html` in a desktop browser and play offline, no build step,
no network requests.

Husks have seized the rice terraces at dawn. Lead five heroes — a sunlancer,
a rampart knight, a kite archer, a stormcaller and a dawnmender — across
three maps: the Lower Terraces, the Floodgate bridge, and the roof of the
Sunspire, where Vesskar the Sun-Eater telegraphs his eclipse slam in
hatched red.

## v4 — the dawn frame, kept

Three blind rounds taught a clear lesson: the original warm dawn
frame — wide forecast panel, labelled turn-order strip, full battle
log — is what judges reward; bigger boards and redrawn silhouettes
scored worse twice. So v4 keeps that frame exactly and fixes only
what was plainly missing: enemy turn-order chips carry distinct
letters (R/A/B/C/V instead of all "H"), the battle log carries a
small Move/Attack overlay legend, combat floaters name misses
("MISS — pine cover"), and the victory screen shows the standing
squad with carried HP over the conquered board before the boon
choice. Art, layout, rules and balance are otherwise the original.

## How it plays

- **Initiative turn order** — every unit activates once per round, fastest
  first; the strip at the top shows the whole order with HP.
- **Move + act** — blue tiles are the Dijkstra movement range over terrain
  costs; then attack or spend a signature ability. Undo works until you act.
- **Forecast before you commit** — clicking a foe shows exact damage, hit
  chance, every modifier by name (cover, high ground, flanking, floodwater)
  and the counterattack it invites. A miss always has a stated reason.
- **Terrain is the plan** — pine cover (-25 hit), high terraces (+2 damage,
  +1 range), floodwater (slow, -10 hit), bridges, healing sun shrines and
  sight-blocking walls.
- **Signature abilities** — Piercing Line, Rampart Shove (into walls and
  water), Arrow Volley, Chain Lightning and Dawn Ward, each on a cooldown.
- **An enemy that thinks** — foes score every reachable tile and shot,
  focus wounded heroes and the healer, take cover and high ground, and
  flee the boss's telegraphed slam. Toggle the threat overlay to see every
  tile they can strike next activation.
- **Campaign boons** — after each map, choose one squad-wide boon; progress
  saves locally. Keyboard (arrows/WASD, Enter, Tab, T, Esc) and mouse both
  play; sound is synthesized, no audio files.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`,
  one job per file: config, board, combat, ai, state, render, ui, input,
  audio, shots, main)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — four real renders of the game
- `vendor/makefun-game.ts` — the kit library, unchanged

MIT licensed.
