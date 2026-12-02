# EmberRunner

> EmberRunner is a browser-based runner where embers ignite trails, heat pressure forces rerouting, and a daily seed keeps every run fresh.

Task: EmberRunner: browser runner where embers ignite paths and force rerouting; better than generic runners by adding heat pressure and daily seeds #game #web _(idea from Jarvis)_

## Why it is better than what exists
- PerfMonkeyCo/browser-perf-runner (PR-triggered perf runs with no gameplay/heat mechanic)
- browserstack/browserstack-runner (CLI-only, no local-first heat pressure loop)
- jakobhellermann/wasm-server-runner (cargo run for browser, no game/runner loop)
- gemini-testing/testplane (heavy mocha/wdio stack, no daily-seed replayability)
- lukeed/uvu (fast test runner, no visual runner experience)
- karma-runner/karma-browserstack-launcher (launcher only, no game loop)

## Features
- Canvas-based endless runner with ember-ignited path segments
- Heat pressure meter: igniting paths raises heat; high heat forces rerouting or slows the runner
- Daily seed: deterministic level layout per calendar day (seeded PRNG), shareable via URL
- Reroute mechanic: embers ignite alternate paths, player must choose or get pushed
- Score, best-score persistence, and heat-pressure difficulty ramp
- Zero-dependency static web app (TypeScript + Vite), runs locally with no paid services
- Core game logic in a framework-agnostic module so it can be wrapped as a plugin
- Unit tests for seed/PRNG, heat, and reroute logic via Vitest

## Stack
TypeScript + Vite + Vitest (plain web, no paid services)

## Becoming a plugin
Core logic lives in src/core/ (pure TS: seeded PRNG, heat model, reroute rules, level gen) with no DOM/canvas imports; the canvas UI in src/ui/ consumes it. Wrap as a plugin by importing the core module and rendering your own UI, or expose a small API (createGame(seed), step(input), state) that a host app or browser extension can call.

## Steps
- [x] 1. Scaffold project: npm init, install vite, typescript, vitest; add index.html, src/main.ts, src/core/, src/ui/
- [x] 2. Write seeded PRNG (mulberry32) and daily-seed helper (YYYY-MM-DD -> uint32) with unit tests
- [x] 3. Implement heat model: ignite() raises heat, decay over time, threshold triggers reroute state; unit tests
- [x] 4. Implement path/level generator from seed: ignited segments, alternate reroute branches, obstacles; unit tests
- [x] 5. Implement game loop core: update(dt, input), score, difficulty ramp, game-over; unit tests
- [x] 6. Build canvas UI: render path, embers, heat meter, score, daily seed badge; wire keyboard/touch input
- [x] 7. Add URL seed sharing: read/write ?seed= in URL, persist best score in localStorage
- [x] 8. Add reroute interaction: ember ignition prompts choice, forced reroute at max heat; integration test
- [x] 9. Add README: how to run (npm install && npm run dev), how to test, how to build, how to turn core into a plugin
- [x] 10. Final check: npm run test && npm run build pass; verify daily seed changes across days
- [x] 11. Fix README best-score key to match persistence.ts (emberrunner:best) or change code to emberrunner.bestScore.
- [x] 12. Rebalance game-over so obstacles/unignited segments do not end runs at ~242px; e.g. slow/push instead of instant death or clear nearby segments on ignite.
- [x] 13. Make createGame validate seed with a clear TypeError and document the exact createGame/update signature for plugin consumers.
- [x] 14. Replace the trivial smoke test with a real core-API smoke test (createGame -> update -> state) and verify daily seed changes across days.
