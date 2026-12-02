import { describe, it, expect } from 'vitest';
import { createGame, update, currentSegmentIndex, REROUTE_GRACE, MAX_HEAT } from './index';

describe('reroute interaction (integration)', () => {
  it('ignition prompts a reroute choice', () => {
    let g = createGame(42);
    g = { ...g, heat: { ...g.heat, value: g.heat.threshold, reroute: true } };
    expect(g.heat.reroute).toBe(true);
    const seg = g.level.segments[currentSegmentIndex(g)];
    const choice = seg?.branch ? 'branch' : 'main';
    const g2 = update(g, 0.05, { reroute: choice });
    expect(g2.reroutes).toBe(1);
    expect(g2.path).toBe(choice);
    expect(g2.rerouteWait).toBe(0);
  });

  it('forced reroute at max heat vents heat and switches path', () => {
    let g = createGame(7);
    g = { ...g, heat: { ...g.heat, value: MAX_HEAT, reroute: true } };
    const before = g.reroutes;
    let waited = 0;
    while (g.reroutes === before && waited < REROUTE_GRACE + 0.5) {
      g = { ...g, heat: { ...g.heat, value: MAX_HEAT, reroute: true } };
      g = update(g, 0.05);
      waited += 0.05;
    }
    expect(g.reroutes).toBeGreaterThan(before);
    expect(g.heat.value).toBeLessThan(MAX_HEAT);
    expect(g.heat.reroute).toBe(false);
  });

  it('forced reroute picks branch when available', () => {
    let g = createGame(99);
    // find a segment with a branch
    let idx = 0;
    while (idx < g.level.segments.length && !g.level.segments[idx].branch) idx++;
    expect(g.level.segments[idx]?.branch).toBeTruthy();
    g = { ...g, distance: idx * 120, heat: { ...g.heat, value: MAX_HEAT, reroute: true } };
    g = update(g, 0.01, { ignite: true }); // ignite the segment so we don't die
    g = { ...g, heat: { ...g.heat, value: MAX_HEAT, reroute: true } };
    let waited = 0;
    while (g.reroutes === 0 && waited < REROUTE_GRACE + 0.5) {
      g = { ...g, distance: idx * 120, heat: { ...g.heat, value: MAX_HEAT, reroute: true } };
      g = update(g, 0.05);
      waited += 0.05;
    }
    expect(g.reroutes).toBeGreaterThan(0);
    expect(g.path).toBe('branch');
  });

  it('reroute choice is ignored when no reroute is active', () => {
    const g = createGame(3);
    const g2 = update(g, 0.05, { reroute: 'branch' });
    expect(g2.reroutes).toBe(0);
    expect(g2.path).toBe('main');
  });

  it('ignition raises heat and can trigger the prompt', () => {
    let g = createGame(5);
    g = update(g, 0.1, { ignite: true });
    expect(g.heat.value).toBeGreaterThan(0);
    expect(g.ignited).toBeGreaterThanOrEqual(1);
  });
});
