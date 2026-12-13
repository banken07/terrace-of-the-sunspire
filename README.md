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

## v2 — visual overhaul

The board now owns the screen: 75px tiles put the 12x9 grid at 900px
(70% of the 1280px frame) beside a slim 352px forecast panel. Every
class was redrawn as a big, distinct silhouette — sun-disc spear,
tower shield, oversized bow, storm hat, halo; horned axe, bone bow,
mill hammer, smoking censer and Vesskar's eclipse corona — with thick
outlines, faction rings and numbered HP bars that read at thumbnail
size. Terrain is clean and high-contrast (big pines, chevron high
terraces, battlement walls, saturated floodwater), range overlays
carry icons (move dots, attack targets, ability stars, threat hatch),
turn-order chips show real class portraits, and all four screenshots
are packed battle boards, including an Arrow Volley squad strike on
the boss inside his own slam telegraph. Rules and balance unchanged.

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
