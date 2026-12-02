import { describe, it, expect } from 'vitest';
import {
  createHeat, ignite, decay, stepHeat, isReroute, isMaxHeat,
  MAX_HEAT, DEFAULT_THRESHOLD, DEFAULT_IGNITE_AMOUNT, DEFAULT_DECAY_RATE,
} from './heat';

describe('createHeat', () => {
  it('starts at zero heat, no reroute', () => {
    const h = createHeat();
    expect(h.value).toBe(0);
    expect(h.threshold).toBe(DEFAULT_THRESHOLD);
    expect(h.reroute).toBe(false);
  });
  it('rejects invalid thresholds', () => {
    expect(() => createHeat(0)).toThrow();
    expect(() => createHeat(-1)).toThrow();
    expect(() => createHeat(101)).toThrow();
    expect(() => createHeat(NaN)).toThrow();
  });
});

describe('ignite', () => {
  it('raises heat by default amount', () => {
    const h = ignite(createHeat());
    expect(h.value).toBeCloseTo(DEFAULT_IGNITE_AMOUNT);
  });
  it('raises heat by custom amount', () => {
    const h = ignite(createHeat(), 25);
    expect(h.value).toBe(25);
  });
  it('clamps at max heat', () => {
    const h = ignite(createHeat(), 500);
    expect(h.value).toBe(MAX_HEAT);
  });
  it('sets reroute when crossing threshold', () => {
    const h = ignite(createHeat(50), 60);
    expect(h.reroute).toBe(true);
  });
  it('does not set reroute below threshold', () => {
    const h = ignite(createHeat(50), 10);
    expect(h.reroute).toBe(false);
  });
  it('does not mutate input', () => {
    const h = createHeat();
    ignite(h, 10);
    expect(h.value).toBe(0);
  });
  it('rejects negative amount', () => {
    expect(() => ignite(createHeat(), -1)).toThrow();
  });
});

describe('decay', () => {
  it('reduces heat over time', () => {
    const h = decay(ignite(createHeat(), 50), 1, 10);
    expect(h.value).toBeCloseTo(40);
  });
  it('clamps at zero', () => {
    const h = decay(ignite(createHeat(), 5), 10, 10);
    expect(h.value).toBe(0);
  });
  it('clears reroute when decayed below threshold', () => {
    const h = decay(ignite(createHeat(50), 60), 5, 10);
    expect(h.value).toBeLessThan(50);
    expect(h.reroute).toBe(false);
  });
  it('keeps reroute when still above threshold', () => {
    const h = decay(ignite(createHeat(50), 60), 0.5, 10);
    expect(h.reroute).toBe(true);
  });
  it('rejects negative dt/rate', () => {
    expect(() => decay(createHeat(), -1)).toThrow();
    expect(() => decay(createHeat(), 1, -1)).toThrow();
  });
  it('uses default decay rate', () => {
    const h = decay(ignite(createHeat(), 50), 1);
    expect(h.value).toBeCloseTo(50 - DEFAULT_DECAY_RATE);
  });
});

describe('stepHeat / isReroute / isMaxHeat', () => {
  it('stepHeat decays', () => {
    const h = stepHeat(ignite(createHeat(), 30), 1);
    expect(h.value).toBeCloseTo(30 - DEFAULT_DECAY_RATE);
  });
  it('isReroute reflects state', () => {
    expect(isReroute(createHeat())).toBe(false);
    expect(isReroute(ignite(createHeat(10), 20))).toBe(true);
  });
  it('isMaxHeat true only at max', () => {
    expect(isMaxHeat(createHeat())).toBe(false);
    expect(isMaxHeat(ignite(createHeat(), 200))).toBe(true);
  });
});
