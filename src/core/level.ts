/** Path/level generator from seed: ignited segments, alternate reroute branches, obstacles.
 *  Framework-agnostic pure TS. */
import { mulberry32 } from './prng';

export interface Obstacle {
  /** Position along the path (0..1 within segment) */
  t: number;
  /** Vertical offset from path center */
  dy: number;
  /** Radius */
  r: number;
}

export interface Branch {
  id: string;
  /** Vertical offset of the alternate path from the main path */
  offsetY: number;
  obstacles: Obstacle[];
}

export interface Segment {
  index: number;
  /** Base vertical position of the main path */
  y: number;
  /** Whether this segment is currently ignited */
  ignited: boolean;
  obstacles: Obstacle[];
  /** Alternate reroute branch, if this segment offers one */
  branch: Branch | null;
}

export interface Level {
  seed: number;
  segments: Segment[];
}

export const DEFAULT_SEGMENT_COUNT = 40;
export const SEGMENT_SPACING = 120; // px along x

/** Generate a deterministic level from a seed. */
export function generateLevel(seed: number, count: number = DEFAULT_SEGMENT_COUNT): Level {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error(`seed must be uint32: ${seed}`);
  }
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`count must be a positive integer: ${count}`);
  }
  const raw = mulberry32(seed);
  const rng = () => raw() / 0x100000000;
  const segments: Segment[] = [];
  for (let i = 0; i < count; i++) {
    const y = (rng() - 0.5) * 160; // -80..80
    const ignited = rng() < 0.35;
    const obstacleCount = Math.floor(rng() * 3); // 0..2
    const obstacles: Obstacle[] = [];
    for (let j = 0; j < obstacleCount; j++) {
      obstacles.push({
        t: 0.15 + rng() * 0.7,
        dy: (rng() - 0.5) * 90,
        r: 6 + rng() * 8,
      });
    }
    let branch: Branch | null = null;
    if (rng() < 0.45) {
      const dir = rng() < 0.5 ? -1 : 1;
      const branchObstacles: Obstacle[] = [];
      const bCount = Math.floor(rng() * 2); // 0..1
      for (let j = 0; j < bCount; j++) {
        branchObstacles.push({
          t: 0.2 + rng() * 0.6,
          dy: (rng() - 0.5) * 60,
          r: 6 + rng() * 8,
        });
      }
      branch = {
        id: `branch-${i}`,
        offsetY: dir * (50 + rng() * 60),
        obstacles: branchObstacles,
      };
    }
    segments.push({ index: i, y, ignited, obstacles, branch });
  }
  return { seed, segments };
}

/** Return a new level with segment `index` ignited (immutable). */
export function igniteSegment(level: Level, index: number): Level {
  if (index < 0 || index >= level.segments.length) {
    throw new Error(`Segment index out of range: ${index}`);
  }
  const segments = level.segments.map((s) =>
    s.index === index ? { ...s, ignited: true } : s,
  );
  return { ...level, segments };
}

/** Count of ignited segments. */
export function ignitedCount(level: Level): number {
  return level.segments.reduce((n, s) => n + (s.ignited ? 1 : 0), 0);
}
