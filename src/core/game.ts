/** Game loop core: update(dt, input), score, difficulty ramp, game-over.
 *  Framework-agnostic pure TS. */
import { generateLevel, igniteSegment, type Level } from './level';
import { createHeat, ignite, decay, isMaxHeat, type HeatState } from './heat';

export interface GameInput {
  /** Ignite the current segment (embers burn obstacles, raise heat) */
  ignite?: boolean;
  /** Reroute choice while reroute state is active */
  reroute?: 'main' | 'branch' | null;
}

export type GameStatus = 'running' | 'over';

export interface GameState {
  seed: number;
  level: Level;
  heat: HeatState;
  /** Distance travelled in px */
  distance: number;
  /** Current speed px/s */
  speed: number;
  /** Score */
  score: number;
  /** Difficulty multiplier (1 = base, grows with distance) */
  difficulty: number;
  /** Which path the player is currently riding */
  path: 'main' | 'branch';
  /** Seconds spent in reroute state without a choice */
  rerouteWait: number;
  status: GameStatus;
  /** Total segments ignited */
  ignited: number;
  /** Total reroutes performed */
  reroutes: number;
  /** Remaining lives (obstacle hits cost one) */
  lives: number;
  /** Seconds of invulnerability remaining after a hit */
  invuln: number;
  /** Seconds of stumble (slowed) remaining after a hit */
  stumble: number;
}

export const BASE_SPEED = 140; // px/s
export const SCORE_PER_PX = 0.1;
export const IGNITE_SCORE = 25;
export const DIFFICULTY_RAMP_PX = 6000; // distance per +1 difficulty
export const REROUTE_GRACE = 1.2; // seconds before forced reroute
export const FORCED_VENT_HEAT = 0.55; // heat fraction after forced reroute
export const SEGMENT_SPACING = 120;
export const START_LIVES = 3;
export const INVULN_SECONDS = 1.2;
export const STUMBLE_SECONDS = 0.7;
export const STUMBLE_SPEED_FACTOR = 0.45;

export interface GameOptions {
  segmentCount?: number;
  baseSpeed?: number;
  lives?: number;
}

export function createGame(seed: number, opts: GameOptions = {}): GameState {
  if (typeof seed !== 'number' || Number.isNaN(seed) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    const shown = seed === null ? 'null' : typeof seed === 'object' ? JSON.stringify(seed) : String(seed);
    throw new TypeError(
      `createGame: seed must be a uint32 integer (0..4294967295), got ${shown} (${typeof seed}). ` +
      `Pass a number, e.g. createGame(todaysSeed()) or createGame(12345).`
    );
  }
  if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new TypeError(`createGame: opts must be an object, got ${String(opts)}`);
  }
  const level = generateLevel(seed, opts.segmentCount ?? 40);
  return {
    seed,
    level,
    heat: createHeat(),
    distance: 0,
    speed: opts.baseSpeed ?? BASE_SPEED,
    score: 0,
    difficulty: 1,
    path: 'main',
    rerouteWait: 0,
    status: 'running',
    ignited: 0,
    reroutes: 0,
    lives: opts.lives ?? START_LIVES,
    invuln: 0,
    stumble: 0,
  };
}

export function currentSegmentIndex(state: GameState): number {
  return Math.floor(state.distance / SEGMENT_SPACING);
}

function obstaclesFor(state: GameState) {
  const seg = state.level.segments[currentSegmentIndex(state)];
  if (!seg) return [];
  if (state.path === 'branch' && seg.branch) return seg.branch.obstacles;
  return seg.obstacles;
}

/** Advance the game by dt seconds. Returns a new state (does not mutate). */
export function update(state: GameState, dt: number, input: GameInput = {}): GameState {
  if (state.status === 'over') return state;
  if (!(dt >= 0)) throw new Error(`dt must be >= 0: ${dt}`);

  const s: GameState = { ...state, level: state.level, heat: state.heat };

  // Difficulty ramp: speed grows with distance
  s.difficulty = 1 + s.distance / DIFFICULTY_RAMP_PX;
  const stumbleFactor = s.stumble > 0 ? STUMBLE_SPEED_FACTOR : 1;
  s.speed = BASE_SPEED * s.difficulty * stumbleFactor;

  // Ignite current segment (and the next one as a nearby clear)
  if (input.ignite) {
    const idx = currentSegmentIndex(s);
    let level = s.level;
    let newly = 0;
    const seg = level.segments[idx];
    if (seg && !seg.ignited) {
      level = igniteSegment(level, idx);
      newly += 1;
    }
    const nextIdx = idx + 1;
    const next = level.segments[nextIdx];
    if (next && !next.ignited) {
      level = igniteSegment(level, nextIdx);
      newly += 1;
    }
    if (newly > 0) {
      s.level = level;
      s.heat = ignite(s.heat);
      s.score += IGNITE_SCORE;
      s.ignited += newly;
    }
  }

  // Reroute handling
  if (s.heat.reroute) {
    if (input.reroute) {
      const seg = s.level.segments[currentSegmentIndex(s)];
      const wantBranch = input.reroute === 'branch' && seg?.branch;
      s.path = wantBranch ? 'branch' : 'main';
      s.reroutes += 1;
      s.rerouteWait = 0;
    } else {
      s.rerouteWait += dt;
      if (isMaxHeat(s.heat) && s.rerouteWait >= REROUTE_GRACE) {
        // Forced reroute: auto-choose branch if available, vent heat
        const seg = s.level.segments[currentSegmentIndex(s)];
        s.path = seg?.branch ? 'branch' : 'main';
        s.heat = { ...s.heat, value: s.heat.threshold * FORCED_VENT_HEAT, reroute: false };
        s.reroutes += 1;
        s.rerouteWait = 0;
      }
    }
  } else {
    s.rerouteWait = 0;
  }

  // Heat decay (after reroute handling so ignite/max-heat is visible)
  s.heat = decay(s.heat, dt);

  // Timers
  s.invuln = Math.max(0, s.invuln - dt);
  s.stumble = Math.max(0, s.stumble - dt);

  // Advance
  s.distance += s.speed * dt;
  s.score += s.speed * dt * SCORE_PER_PX;

  // Collision: obstacle on current path of current segment
  const obstacles = obstaclesFor(s);
  if (obstacles.length > 0 && s.invuln <= 0) {
    const seg = s.level.segments[currentSegmentIndex(s)];
    if (seg && !seg.ignited) {
      // Stumble: lose a life, burn through the segment, brief invulnerability
      s.lives -= 1;
      s.invuln = INVULN_SECONDS;
      s.stumble = STUMBLE_SECONDS;
      s.level = igniteSegment(s.level, currentSegmentIndex(s));
      if (s.lives <= 0) {
        s.status = 'over';
      }
    }
  }

  return s;
}

export function isGameOver(state: GameState): boolean {
  return state.status === 'over';
}
