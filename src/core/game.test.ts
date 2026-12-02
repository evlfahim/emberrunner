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
    expect(g2.ignited).toBe(1);
    expect(g2.heat.value).toBeGreaterThan(0);
    expect(g2.score).toBeGreaterThanOrEqual(IGNITE_SCORE);
  });

  it('does not double-ignite the same segment', () => {
    const g = createGame(5);
    const g2 = update(g, 0.1, { ignite: true });
    const g3 = update(g2, 0.01, { ignite: true });
    expect(g3.ignited).toBe(1);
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
