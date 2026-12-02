import { describe, it, expect } from 'vitest';
import { dailySeed, todayString, todaysSeed } from './seed';

describe('dailySeed', () => {
  it('is deterministic', () => {
    expect(dailySeed('2026-12-02')).toBe(dailySeed('2026-12-02'));
  });
  it('returns a uint32', () => {
    const s = dailySeed('2026-12-02');
    expect(Number.isInteger(s)).toBe(true);
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThan(2 ** 32);
  });
  it('differs across days', () => {
    expect(dailySeed('2026-12-02')).not.toBe(dailySeed('2026-12-03'));
  });
  it('throws on bad format', () => {
    expect(() => dailySeed('12/02/2026')).toThrow();
    expect(() => dailySeed('2026-2-2')).toThrow();
  });
  it('throws on invalid calendar date', () => {
    expect(() => dailySeed('2026-02-30')).toThrow();
  });
});

describe('todayString', () => {
  it('formats as YYYY-MM-DD', () => {
    expect(todayString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('todaysSeed', () => {
  it('equals dailySeed of todayString', () => {
    const now = new Date(2026, 11, 2);
    expect(todaysSeed(now)).toBe(dailySeed(todayString(now)));
  });
});
