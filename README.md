# Pasar Malam GP — drift for Sambal Boost through a 6-track night-market season

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ardanfthllh/pasar-malam-gp-season/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ardanfthllh/pasar-malam-gp-season/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Drift corners to charge Sambal Boost, fire it down the straights, and outrun eight
stall-keeper rivals across a six-race night-market championship.** You start 5th on the
grid under the lanterns; where you finish the season is up to your drifting, your refits
and your nerve around the food carts.

## Controls

| Action | Keys |
|---|---|
| Drive | Arrow keys / WASD (touch: drag to steer) |
| Sambal Boost | SPACE or Shift (charged by drifting) |
| Use item | E or Ctrl |
| Pause / restart / quit | P or Esc, then R / Q |
| Mute | M |
| Menus | Arrows + ENTER (G garage · R race · T season table) |

## The season, by the numbers

- **6 night-market tracks** — Alun-Alun Lantern Loop, Sate Row Sprint, Ferris Wheel
  Circuit, Riverbank Night Run, Old Town Alley GP, Grand Pasar Final. Each is its own
  centreline with its own landmark, lap count, road width and cart density. You choose
  the order; each circuit runs once per season.
- **8 named AI rivals** — Bu Sari, Pak Haji Rudi, Dewi Lampion, Bimo Bakso, Nenek Warti,
  Fajar Kembang Api, Sinta Soto and Raja Ondel — each with a home stall, catchphrase and
  distinct driving style (corner bravery, drift habit, boost timing, aggression, mistake
  rate, item appetite) plus mild rubber-banding.
- **256 kart refits** — 4 slots (Engine, Tires, Sambal Tank, Lantern Aero) x 4 named tiers
  each, bought with coins from finishes and satay, all feeding real physics stats: top
  speed, acceleration, grip, drift charge, boost power and tank size.
- **5 items** — Sate Ayam skewers on the racing line (points + boost + coins), plus item
  boxes dealing Cabe Rawit boost bursts, Es Teh grip, Daun Pisang slicks to drop, and
  Lampion Bintang shields. Trailing karts draw stronger firepower.
- **4 night weathers** — clear lantern night, drizzle (low grip, live puddles, double
  drift charge), festival fireworks (gusts shove you sideways, satay pays double) and
  blackout (race by headlight and lantern glow).
- **Hazards** — solid food carts, rain puddles, crowd crossings, dropped slicks.
- **Championship scoring** — 12-9-7-5-4-3-2-1-0 points per finish, a bonus point for the
  satay king of each race, standings tie-broken by wins then podiums, champion podium
  after round 6.
- **12 feats** — drift chains, satay collecting, photo finishes, clean nights, comebacks,
  slick hits, rain wins and the season title, tracked live with HUD toasts.

## How a season flows

Title → **garage** (spend coins on refits) → **track select** (pick tonight's circuit,
see its night condition) → **race** (3–4 laps, 9 karts, live position tower, minimap,
boost meter, item slot) → **results** (points + coins) → back to the garage, until the
**champion podium** after round 6. The season table (T) shows standings and feats anytime.

## Run it

Static files, no build step, no network, no assets — canvas 2D art and WebAudio-synthesized
sound (engine, drift, chimes, fanfare, pentatonic menu loop):

```sh
node serve.ts          # then open http://localhost:8080
```

Hand in / verify the dossier exactly like the kit starter:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are deterministic scenes of the real game (`?shot=race|garage|tracks|season`,
listed in `shots.json`); the race shot simulates ~24 seconds of autopilot racing before
freezing, so the HUD, nameplates and position tower are exactly where real play puts them.

## Source map

`game/src/` is split by system so the outline reads like the game plays:
`tracks-catalog.js` (6 circuits + geometry), `rivals-roster.js` (8 rivals),
`refit-garage.js` (256 builds), `items-and-hazards.js` (5 items), `weather-nights.js`
(4 nights), `season-points.js` (championship), `feats-achievements.js` (12 feats),
`kart-physics.js` (drift/boost model), `ai-drivers.js`, `render-market.js`,
`render-karts.js`, `hud.js`, `screens.js`, `sound-synth.js`, `input.js`, `shots.js`,
`main.js` (state machine + race loop).
