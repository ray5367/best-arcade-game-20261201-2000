# MOTHKEEPER — Lantern of the Hollow

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ray5367/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ray5367/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

You are the keeper of the last lantern in the Hollow. Light-moths drift down out of the dark and only your lantern's glow can catch them — steer into them to scoop them up, chain catches into a combo, and risk the open sky for golden embers worth +150. Shadow-bats hunt the same light: one touch snuffs a flame, and you carry only three. Each wave brings the moths faster and the bats in crueller shapes — zigzag hunters from wave 3, divers that drop on you from wave 5 — while near misses pay +25 for flying close to danger. Survive the night, chase the combo, and keep the flame alive.

## How to run

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. The game is plain static files under `game/` — no build step, no network request, all sound synthesized live with WebAudio.

## Controls

- **Move:** WASD / arrow keys, or steer with the mouse (the keeper glides to your pointer)
- **Start / restart:** Enter, Space, or click — R restarts instantly from anywhere
- **Mute:** M

## Screenshots

The four renders in `screenshots/` are real frames of this game's own code, taken in headless Chrome from deterministic states: `?shot=start`, `?shot=play`, `?shot=wave`, and `?shot=end` (each with `&seed=1`). The first by name is the cover.

Built for the [make.fun](https://make.fun/) best-arcade-game bounty.
