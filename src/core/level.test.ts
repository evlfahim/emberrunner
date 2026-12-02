import { describe, it, expect } from 'vitest';
import { generateLevel, igniteSegment, ignitedCount, DEFAULT_SEGMENT_COUNT } from './level';

describe('generateLevel', () => {
  it('is deterministic for the same seed', () => {
    const a = generateLevel(12345);
    const b = generateLevel(12345);
    expect(a).toEqual(b);
  });

  it('differs across seeds', () => {
    const a = generateLevel(1);
    const b = generateLevel(2);
    expect(a.segments.map((s) => s.y)).not.toEqual(b.segments.map((s) => s.y));
  });

  it('generates the requested number of segments', () => {
    const lvl = generateLevel(42, 10);
    expect(lvl.segments).toHaveLength(10);
    expect(lvl.segments.map((s) => s.index)).toEqual([...Array(10).keys()]);
  });

  it('defaults to DEFAULT_SEGMENT_COUNT', () => {
    expect(generateLevel(7).segments).toHaveLength(DEFAULT_SEGMENT_COUNT);
  });

  it('produces valid obstacles and branches', () => {
    const lvl = generateLevel(99, 30);
    for (const s of lvl.segments) {
      for (const o of s.obstacles) {
        expect(o.t).toBeGreaterThan(0);
        expect(o.t).toBeLessThan(1);
        expect(o.r).toBeGreaterThan(0);
      }
      if (s.branch) {
        expect(s.branch.offsetY).not.toBe(0);
        expect(s.branch.id).toContain(`branch-${s.index}`);
        for (const o of s.branch.obstacles) {
          expect(o.t).toBeGreaterThan(0);
          expect(o.t).toBeLessThan(1);
        }
      }
    }
  });

  it('rejects invalid seed/count', () => {
    expect(() => generateLevel(-1)).toThrow();
    expect(() => generateLevel(2 ** 32)).toThrow();
    expect(() => generateLevel(1.5)).toThrow();
    expect(() => generateLevel(1, 0)).toThrow();
  });
});

describe('igniteSegment / ignitedCount', () => {
  it('ignites a segment immutably', () => {
    const lvl = generateLevel(5, 5);
    const before = ignitedCount(lvl);
    const target = lvl.segments.findIndex((s) => !s.ignited);
    const next = igniteSegment(lvl, target);
    expect(next).not.toBe(lvl);
    expect(next.segments[target].ignited).toBe(true);
    expect(lvl.segments[target].ignited).toBe(false);
    expect(ignitedCount(next)).toBe(before + 1);
  });

  it('throws on out-of-range index', () => {
    const lvl = generateLevel(5, 3);
    expect(() => igniteSegment(lvl, 3)).toThrow();
    expect(() => igniteSegment(lvl, -1)).toThrow();
  });
});
