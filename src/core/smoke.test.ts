import { describe, it, expect } from 'vitest';
import { createGame, update, isGameOver, currentSegmentIndex } from './game';
import { dailySeed, todaysSeed, todayString } from './seed';
import { parseSeedParam, formatSeedParam, parseBestScore, formatBestScore, BEST_SCORE_KEY } from './persistence';

describe('core API smoke test', () => {
  it('createGame -> update -> state advances deterministically', () => {
    const seed = dailySeed('2026-12-02');
    let state = createGame(seed);
    expect(state.seed).toBe(seed);
    expect(state.status).toBe('running');
    expect(state.lives).toBeGreaterThan(0);
    expect(state.level.segments.length).toBeGreaterThan(0);

    for (let i = 0; i < 120; i++) {
      state = update(state, 1 / 60, { ignite: i % 20 === 0 });
    }
    expect(state.distance).toBeGreaterThan(0);
    expect(state.score).toBeGreaterThan(0);
    expect(state.heat.value).toBeGreaterThanOrEqual(0);
    expect(typeof state.difficulty).toBe('number');
    expect(typeof isGameOver(state)).toBe('boolean');
    expect(currentSegmentIndex(state)).toBeGreaterThanOrEqual(0);

    // Determinism: same seed + same inputs -> identical state
    let a = createGame(seed);
    let b = createGame(seed);
    for (let i = 0; i < 120; i++) {
      const input = { ignite: i % 20 === 0 };
      a = update(a, 1 / 60, input);
      b = update(b, 1 / 60, input);
    }
    expect(a.distance).toBe(b.distance);
    expect(a.score).toBe(b.score);
    expect(a.lives).toBe(b.lives);
  });

  it('daily seed changes across days and is stable', () => {
    const seeds = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map(dailySeed);
    expect(new Set(seeds).size).toBe(seeds.length);
    for (const d of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) {
      expect(dailySeed(d)).toBe(dailySeed(d));
    }
    expect(todaysSeed(new Date(2026, 11, 2))).toBe(dailySeed(todayString(new Date(2026, 11, 2))));
  });

  it('URL seed param round-trips and best-score helpers work', () => {
    const seed = dailySeed('2026-12-02');
    const search = `?${formatSeedParam(seed)}`;
    expect(parseSeedParam(search)).toBe(seed);
    expect(parseSeedParam('?seed=notanumber')).toBeNull();
    expect(parseBestScore(formatBestScore(123.9))).toBe(123);
    expect(parseBestScore('garbage')).toBe(0);
    expect(BEST_SCORE_KEY).toBe('emberrunner:best');
  });
});
