# The Long Cast at Wrenwater

A complete, original fishing game for the desktop browser. One small lake,
three spots, twelve fish, and a single long day — dawn to dusk — to learn
them. Static files only: no network, no build step, no assets. Every fish,
reed, cloud and coin sound is drawn or synthesised by the game's own code.

## Play

Open `game/index.html` in a desktop browser (or serve the folder:
`node serve.ts` from the kit starter, or any static file server).

- **Choose where** — keys `1` / `2` / `3` or the tabs: Reed Shallows,
  Deep Channel, Old Pier. Which fish will feed depends on the spot, the
  hour (05:30–20:30), the weather (clear, breeze, overcast, light rain,
  mist), how far you cast, and your lure and bait. The spot tabs count how
  many species are biting there right now.
- **Cast** — aim with the mouse, **hold** click or SPACE to charge, release
  to throw. Near bank, open water and the far shelf hold different fish;
  better rods cast farther and reel faster.
- **Read the bite** — a shadow slides in, then the bobber starts telling
  the truth in the fish's own rhythm: a sulker sinks it slow and heavy, a
  dasher double-dips, a nibbler taps, a snapper gives no warning at all.
  Strike (click / SPACE) only when the bobber plunges clean under.
  Striking early scares the fish; striking late feeds it for free.
- **Fight it** — **hold** to reel, **release** when the fish turns tail-up
  and surges. Reeling into a run spikes line tension toward the snap;
  slack line lets the hook work free. The fish tires when you gain line
  against its calm swimming. Rod bend, line colour and the tension meter
  all tell the same story.
- **Sell and upgrade** — landed fish go in the basket (the catch card
  counts them). `B` opens the dockside shop: the day's log with every
  fish, its weight and value, the day's worth, and four gear tracks
  (rod, line, lure, bait) that visibly change the cast, the fight and
  which fish will look at you.
- **Journal & quests** — `J` shows the species checklist with personal
  bests and hints for the fish you have not met, plus three promises
  (quests) drawn each morning and paid in coins. Catch streaks pay a
  bonus; clean fights earn a value bonus at the dock; roughly one fish in
  fifty is a gilded variant worth eight times more. The Wrenwater King
  only moves in mist at the day's edges.

Keys: `P` pause, `M` mute, `H` help, `R` reel in an empty line,
`Esc` closes panels. Coins, gear, journal and day count persist in
`localStorage`. All sound is WebAudio synthesis (cast whoosh, plip,
nibble taps, the plunge, reel ratchet, drag, splash, coins, quest bell,
water ambience and occasional swallows).

## Source layout

Each file has one job and is named for it:

| File | Job |
| --- | --- |
| `game/index.html`, `game/styles.css` | Page shell that frames the canvas |
| `game/js/main.js` | State, input, frame loop, day flow, screenshot scenes |
| `game/js/fish-species.js` | The twelve species, temperaments, and the fish painter |
| `game/js/spots-and-weather.js` | Spots, clock phases, weather, bite tables, quests |
| `game/js/water-and-sky.js` | Sky, sun, hills, water, weeds, pier, mist, rain |
| `game/js/angler-and-rod.js` | The fisher, rod bend, line sag/tension, bobber, bait |
| `game/js/cast-and-bite.js` | Cast power and flight; the bite-tell state machine |
| `game/js/reel-fight.js` | Surges, tension, stamina, landing or losing the fish |
| `game/js/log-and-shop.js` | Gear catalogue; shop / day-log and journal panels |
| `game/js/hud-and-panels.js` | Top bar, tension meter, catch card, title, help |
| `game/js/audio-synth.js` | Every sound, synthesised with WebAudio |

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` via the vendored `vendor/makefun-game.ts`, deterministically.

## Screenshots

Real renders of the game's own code (`?shot=cover|catch|shop|dusk` arranges
genuine game state — a mid-fight carp, a landed catch card, the shop log, a
misty dusk bite at the pier — and freezes the simulation; nothing is
composited):

1. `01-cover.jpg` — dawn at the Reed Shallows, a copper carp on the line,
   tension meter and catch count visible.
2. `02-catch.jpg` — catch #7 landed in the Deep Channel, card and numbers.
3. `03-shop.jpg` — the day's log, the day's worth, and gear upgrades.
4. `04-dusk.jpg` — misty dusk at the Old Pier, a lantern eel mouthing the
   bait, quest kept.

## License

MIT — see `LICENSE`.
