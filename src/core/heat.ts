/** Heat model: igniting paths raises heat; heat decays over time;
 *  crossing the threshold triggers reroute state. Framework-agnostic. */

export interface HeatState {
  /** Current heat, 0..100 */
  value: number;
  /** Heat level at which reroute state triggers */
  threshold: number;
  /** True while heat is at/above threshold (reroute state active) */
  reroute: boolean;
}

export const MAX_HEAT = 100;
export const DEFAULT_THRESHOLD = 70;
export const DEFAULT_IGNITE_AMOUNT = 14;
export const DEFAULT_DECAY_RATE = 7; // heat per second

export function createHeat(threshold: number = DEFAULT_THRESHOLD): HeatState {
  if (!(threshold > 0 && threshold <= MAX_HEAT)) {
    throw new Error(`Threshold must be in (0, ${MAX_HEAT}]: ${threshold}`);
  }
  return { value: 0, threshold, reroute: false };
}

function clamp(v: number): number {
  return Math.max(0, Math.min(MAX_HEAT, v));
}

/** Ignite: raise heat by amount. Returns new state (does not mutate). */
export function ignite(
  h: HeatState,
  amount: number = DEFAULT_IGNITE_AMOUNT,
): HeatState {
  if (!(amount >= 0)) throw new Error(`Ignite amount must be >= 0: ${amount}`);
  const value = clamp(h.value + amount);
  return { ...h, value, reroute: value >= h.threshold };
}

/** Decay heat over dt seconds. Returns new state (does not mutate). */
export function decay(
  h: HeatState,
  dt: number,
  rate: number = DEFAULT_DECAY_RATE,
): HeatState {
  if (!(dt >= 0)) throw new Error(`dt must be >= 0: ${dt}`);
  if (!(rate >= 0)) throw new Error(`rate must be >= 0: ${rate}`);
  const value = clamp(h.value - rate * dt);
  return { ...h, value, reroute: value >= h.threshold };
}

/** Advance heat by dt seconds (decay). Convenience wrapper. */
export function stepHeat(h: HeatState, dt: number, rate: number = DEFAULT_DECAY_RATE): HeatState {
  return decay(h, dt, rate);
}

/** True when heat is at/above threshold (reroute state). */
export function isReroute(h: HeatState): boolean {
  return h.reroute;
}

/** True when heat is pinned at max (forced reroute territory). */
export function isMaxHeat(h: HeatState): boolean {
  return h.value >= MAX_HEAT;
}
