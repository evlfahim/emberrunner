import { describe, it, expect } from 'vitest';
import { render } from './renderer';
import { createGame, update } from '../core/game';

function mockCtx() {
  const calls: string[] = [];
  const grad = { addColorStop: () => {} };
  const ctx: any = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === 'measureText') return () => ({ width: 50 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
      if (prop === 'fillText' || prop === 'strokeRect' || prop === 'fillRect' || prop === 'arc' || prop === 'beginPath' || prop === 'moveTo' || prop === 'lineTo' || prop === 'stroke' || prop === 'fill') {
        return () => { calls.push(String(prop)); };
      }
      return () => {};
    },
    set: () => true,
  });
  return { ctx, calls };
}

describe('render', () => {
  it('renders without throwing for a fresh game', () => {
    const state = createGame(12345);
    const { ctx, calls } = mockCtx();
    render(ctx, state, { width: 960, height: 540, playerX: 240, centerY: 270 });
    expect(calls.length).toBeGreaterThan(0);
  });

  it('renders after updates and game over', () => {
    let state = createGame(999);
    for (let i = 0; i < 200; i++) state = update(state, 0.05, { ignite: i % 3 === 0 });
    const { ctx } = mockCtx();
    expect(() => render(ctx, state, { width: 960, height: 540, playerX: 240, centerY: 270 })).not.toThrow();
  });
});
