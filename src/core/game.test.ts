import { describe, it, expect } from 'vitest';
import { createGame, update, currentSegmentIndex, isGameOver, BASE_SPEED, IGNITE_SCORE } from './game';

describe('createGame', () => {
  it('creates a running game with zeroed stats', () => {
    const g = createGame(12345);
    expect(g.status).toBe('running');
    expect(g.distance).toBe(0);
    expect(g.score).toBe(0);
    expect(g.difficulty).toBe(1);
    expect(g.path).toBe('main');
    expect(g.seed).toBe(12345);
  });
});

describe('update', () => {
  it('advances distance and score', () => {
    const g = createGame(1);
    const g2 = update(g, 0.5);
    expect(g2.distance).toBeGreaterThan(0);
    expect(g2.score).toBeGreaterThan(0);
  });

  it('does not mutate input state', () => {
    const g = createGame(1);
    const d = g.distance;
    update(g, 0.5);
    expect(g.distance).toBe(d);
  });

  it('ignites current segment and raises heat + score', () => {
    const g = createGame(5);
    const g2 = update(g, 0.1, { ignite: true });
    expect(g2.ignited).toBeGreaterThanOrEqual(1);
    expect(g2.heat.value).toBeGreaterThan(0);
    expect(g2.score).toBeGreaterThanOrEqual(IGNITE_SCORE);
  });

  it('does not double-ignite the same segment', () => {
    const g = createGame(5);
    const g2 = update(g, 0.1, { ignite: true });
    const g3 = update(g2, 0.01, { ignite: true });
    expect(g3.ignited).toBe(g2.ignited);
  });

  it('ramps difficulty with distance', () => {
    let g = createGame(1);
    for (let i = 0; i < 200; i++) g = update(g, 0.1);
    expect(g.difficulty).toBeGreaterThan(1);
    expect(g.speed).toBeGreaterThan(BASE_SPEED);
  });

  it('handles reroute choice', () => {
    let g = createGame(1);
    // force reroute by igniting repeatedly
    for (let i = 0; i < 10; i++) g = update(g, 0.05, { ignite: true });
    if (g.heat.reroute) {
      const g2 = update(g, 0.05, { reroute: 'branch' });
      expect(g2.reroutes).toBe(1);
    }
  });

  it('game over is terminal', () => {
    let g = createGame(1);
    for (let i = 0; i < 500 && g.status === 'running'; i++) g = update(g, 0.1);
    if (g.status === 'over') {
      const g2 = update(g, 0.1);
      expect(g2).toBe(g);
      expect(isGameOver(g2)).toBe(true);
    }
  });

  it('rejects negative dt', () => {
    const g = createGame(1);
    expect(() => update(g, -1)).toThrow();
  });
});

describe('currentSegmentIndex', () => {
  it('maps distance to segment', () => {
    const g = createGame(1);
    expect(currentSegmentIndex(g)).toBe(0);
    const g2 = { ...g, distance: 250 };
    expect(currentSegmentIndex(g2)).toBe(2);
  });
});

describe('rebalance: lives, stumble, nearby clear', () => {
  it('obstacle hit costs a life and stumbles instead of ending the run', () => {
    let g = createGame(1);
    // force an unignited segment with obstacles
    g = { ...g, level: { ...g.level, segments: g.level.segments.map((s, i) => i === 0 ? { ...s, ignited: false, obstacles: [{ t: 0.5, dy: 0, r: 8 }] } : s) } };
    const g2 = update(g, 0.05);
    expect(g2.lives).toBe(g.lives - 1);
    expect(g2.status).toBe('running');
    expect(g2.stumble).toBeGreaterThan(0);
  });

  it('game over only after lives run out', () => {
    let g = createGame(1, { lives: 1 });
    g = { ...g, level: { ...g.level, segments: g.level.segments.map((s, i) => i === 0 ? { ...s, ignited: false, obstacles: [{ t: 0.5, dy: 0, r: 8 }] } : s) } };
    const g2 = update(g, 0.05);
    expect(g2.lives).toBe(0);
    expect(g2.status).toBe('over');
  });

  it('invulnerability prevents immediate re-hit', () => {
    let g = createGame(1);
    g = { ...g, level: { ...g.level, segments: g.level.segments.map((s, i) => i === 0 ? { ...s, ignited: false, obstacles: [{ t: 0.5, dy: 0, r: 8 }] } : s) } };
    const g2 = update(g, 0.05);
    const livesAfter = g2.lives;
    const g3 = update(g2, 0.01);
    expect(g3.lives).toBe(livesAfter);
  });

  it('ignite clears the next segment too', () => {
    let g = createGame(5);
    g = { ...g, level: { ...g.level, segments: g.level.segments.map((s) => ({ ...s, ignited: false })) } };
    const g2 = update(g, 0.05, { ignite: true });
    expect(g2.level.segments[0].ignited).toBe(true);
    expect(g2.level.segments[1].ignited).toBe(true);
  });
});

describe('createGame seed validation', () => {
  it('throws TypeError for non-number seed', () => {
    // @ts-expect-error runtime check
    expect(() => createGame({ seed: 1 })).toThrow(TypeError);
  });
  it('throws TypeError for non-integer seed', () => {
    expect(() => createGame(1.5)).toThrow(TypeError);
  });
  it('throws TypeError for out-of-range seed', () => {
    expect(() => createGame(-1)).toThrow(TypeError);
    expect(() => createGame(0x100000000)).toThrow(TypeError);
  });
  it('throws TypeError for NaN seed', () => {
    expect(() => createGame(NaN)).toThrow(TypeError);
  });
  it('throws TypeError for non-object opts', () => {
    // @ts-expect-error runtime check
    expect(() => createGame(1, 42)).toThrow(TypeError);
  });
  it('accepts boundary seeds 0 and 0xffffffff', () => {
    expect(createGame(0).seed).toBe(0);
    expect(createGame(0xffffffff).seed).toBe(0xffffffff);
  });
});
