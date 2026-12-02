# EmberRunner

A browser-based runner where embers ignite trails, heat pressure forces rerouting, and a daily seed keeps every run fresh.

## Features

- Canvas-based endless runner with ember-ignited path segments
- Heat pressure meter: igniting paths raises heat; high heat forces rerouting or slows the runner
- Daily seed: deterministic level layout per calendar day (seeded PRNG), shareable via `?seed=` URL
- Reroute mechanic: embers ignite alternate paths; the player chooses or is pushed
- Score, best-score persistence (localStorage), and heat-pressure difficulty ramp
- Zero-dependency static web app (TypeScript + Vite), runs locally with no paid services
- Core game logic in a framework-agnostic module (`src/core/`) so it can be wrapped as a plugin
- Unit tests for seed/PRNG, heat, reroute, level, game loop, persistence and renderer via Vitest

## How to run

```bash
npm install
npm run dev
```

Then open the printed local URL (default http://localhost:5173).

## How to test

```bash
npm test
```

Runs the full Vitest suite (unit + integration tests).

## How to build

```bash
npm run build
```

Type-checks (`tsc --noEmit`) and produces a static bundle in `dist/`. Preview with `npm run preview`.

## Game rules

- Igniting the current segment burns obstacles and raises heat. Ignite also clears the next segment as a nearby rescue.
- Obstacles on an unignited segment cost a life (3 lives) and trigger a brief stumble (slowed speed + invulnerability) instead of instant game over.
- Heat decays over time; crossing the threshold triggers a reroute prompt. At max heat, a forced reroute vents heat after a grace period.
- Score grows with distance and ignitions; difficulty ramps with distance.

## Controls

- **Space / ↑ / Enter** — ignite the current segment
- **← / →** — choose main path / branch path during a reroute prompt
- **Enter** — restart after game over
- **Touch** — tap to ignite; tap left/right half of the screen to reroute

## Daily seed & sharing

The level is generated from a 32-bit seed. By default the seed is derived from today's calendar date (`YYYY-MM-DD`), so every day is a fresh, deterministic run. Share a run by appending `?seed=<number>` to the URL — the seed is read from the URL on load and written back via `history.replace`. Best score is persisted in `localStorage` under `emberrunner:best`.

## Turning the core into a plugin

All game logic lives in `src/core/` — pure TypeScript with no DOM/canvas imports. To reuse it in a host app or browser extension, import the core module and drive it yourself:

```ts
import { createGame, update, currentSegmentIndex, isGameOver, todaysSeed } from './src/core';

// createGame(seed: number, opts?: GameOptions): GameState
//   seed — uint32 integer (0..4294967295); throws TypeError otherwise
//   opts — optional { segmentCount?: number; baseSpeed?: number; lives?: number }
let game = createGame(todaysSeed());

// update(state: GameState, dt: number, input?: GameInput): GameState
//   dt — seconds (>= 0); input — { ignite?: boolean; reroute?: 'main' | 'branch' | null }
//   Returns a NEW GameState (does not mutate the input).
game = update(game, dt, { ignite: pressed, reroute: 'main' });

// read state:
game.score; game.heat.value; game.path; game.status;
```

`GameState` exposes: `seed`, `level`, `heat` (`{ value, threshold, reroute, ... }`), `distance`, `speed`, `score`, `difficulty`, `path` (`'main' | 'branch'`), `rerouteWait`, `status` (`'running' | 'over'`), `ignited`, `reroutes`, `lives`, `invuln`, `stumble`.

The UI (`src/ui/`) is a thin canvas renderer on top of this API. A host app can render its own UI from the same state, or wrap `createGame`/`update` in a small plugin interface.

## Project layout

- `src/core/` — pure logic: `prng`, `seed`, `heat`, `level`, `game`, `persistence`
- `src/ui/` — canvas renderer and input wiring
- `src/main.ts` — app entry point

## License

MIT
