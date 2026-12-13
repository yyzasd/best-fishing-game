# Tideledger — One Day on the Water

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yyzasd/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yyzasd/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideledger** is an original fishing game about one working day. The
harbour ledger wants **1,600 coins before dusk**; you have a dock, a
bamboo pole, and four stretches of water that get richer — and less
forgiving — the further out you can reach. Cast into the drifting
golden ring, tell a nibble from a bite, strike on the **!**, then read
the fish: it telegraphs its runs, and the line snaps if you bully it
and slips if you baby it. Every catch is weighed, priced, logged by
species, and sold into tackle — a stronger rod, a faster reel, better
bait, a boat, a lantern boat — until the Moonlit Cove opens and
something pale and enormous is rumoured to rise.

![Mid-fight at golden hour: an Ember Snapper thrashing, tension in the green](screenshots/1-cover.jpg)

## How to play

| Control | Action |
| --- | --- |
| Hold + release Space / mouse / touch | Charge and throw the cast |
| ← → or mouse height | Aim the cast arc |
| Press on the **!** | Hook the bite (under 0.3 s = perfect hook, +25%) |
| Hold / release | Reel in the green; ease off when the fish runs |
| 1–4 | Fishing spots (Reed Shallows, Harbour Pier, Kelp Deep, Moonlit Cove) |
| B / L / ? | Tackle shop · species log · help |
| P / Esc · M · R | Pause · mute · restart the day |

- **The cast matters.** Power sweeps back and forth; the dotted arc
  previews the landing. Shallows bite fast and pay little, the Deep
  is slow and rich, and the golden ring blesses a cast with rarer
  fish and +20% value.
- **The bite must be read.** Nibbles ripple the bobber and lie;
  striking early scares the fish. The real bite flashes **!** for
  under a second.
- **The fight is a conversation.** Five temperaments — calm, darting,
  heavy, sly, royal — telegraph their surges with a ⚠ and a thrash.
  Reel hard while the fish rests, give line while it runs, keep
  tension out of the red and off the slack.
- **The day moves.** Dawn to dusk in four minutes: light, palette and
  the lighthouse beam all turn; weather rolls through (rain makes
  fish rise, breeze wobbles the line). The quota clock never stops
  while you fish.
- **The ledger remembers.** 14 invented species with rarity stars,
  weights and habits; a species log with counts and personal bests;
  combos, achievements, a tackle shop whose gear visibly changes the
  cast, and a best-day record kept between visits.

![The harbour tackle shop](screenshots/2-shop.jpg)
![A Moonfin under the cove moon](screenshots/3-catch.jpg)

## Run it

No build step, no dependencies, no network requests — every fish,
wave and sound is drawn or synthesised in code.

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`.

## Structure

- `game/index.html` — the page shell (canvas + status line)
- `game/src/species.js` — 14 species, 4 spots, the tackle catalogue
- `game/src/game.js` — the rules: cast, bite, fight, shop, day cycle
- `game/src/scene.js` — sky, sea, weather, particles, spot dressing
- `game/src/fish-art.js` — procedural fish, angler, dock and boat
- `game/src/ui.js` — ledger bar, meters, shop/log/help/catch panels
- `game/src/audio.js` — WebAudio-synthesised sea and sound effects
- `game/src/main.js` — boot, frame loop, keyboard/mouse/touch input
- `main.ts` — hands `game/` + `screenshots/` in and writes the dossier

MIT licensed. All names, fish, art and sounds are original to this entry.
