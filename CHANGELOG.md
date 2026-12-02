# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-02

### Added
- Canvas-based endless runner with ember-ignited path segments
- Heat pressure meter: igniting raises heat; high heat forces rerouting or slows the runner
- Daily seed: deterministic level layout per calendar day (seeded PRNG), shareable via `?seed=` URL
- Reroute mechanic: embers ignite alternate paths; the player chooses or is pushed
- Score, best-score persistence (localStorage), and heat-pressure difficulty ramp
- Zero-dependency static web app (TypeScript + Vite)
- Framework-agnostic core (`src/core/`) with a plugin-ready API (`createGame`, `update`)
- Vitest unit + integration tests for seed/PRNG, heat, reroute, level, game loop, persistence and renderer
