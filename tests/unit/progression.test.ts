import { describe, expect, it } from 'vitest';
import balance from '../../src/domain/config/balance.json';
import { LevelFlow } from '../../src/domain/progression/LevelFlow';
import { pointsForWave } from '../../src/domain/progression/ScoreCalculator';
import { SurvivorModeManager } from '../../src/domain/progression/SurvivorModeManager';

// REQ-01.2.1 · CA-01.2.1.1 · TSK-01.2.1.1 · TST-01.2.1.1
describe('LevelFlow terminal states', () => {
  it.each([
    ['street', 1],
    ['building', 2],
    ['apartment', 3],
    ['shooter', 3],
    ['reveal', 3],
    ['survivor', 1],
  ] as const)('preserves the level after a defeat in %s', (stage, level) => {
    const flow = new LevelFlow(stage);

    flow.defeat();
    flow.defeat();

    expect(flow.advance()).toBe('defeat');
    expect(flow.level()).toBe(level);
  });

  it('preserves the completed campaign if a defeat arrives after the reveal', () => {
    const flow = new LevelFlow('reveal');
    expect(flow.advance()).toBe('complete');

    flow.defeat();

    expect(flow.advance()).toBe('complete');
    expect(flow.level()).toBe(3);
  });
});

// REQ-01.2.2 · CA-01.2.2.1 · TSK-01.2.2.1 · TST-01.2.2.1
describe('Survivor wave rewards', () => {
  const { waveSeconds } = balance.survivor;

  it('awards each completed wave once and applies a victim only to its current wave', () => {
    const survivor = new SurvivorModeManager();
    expect(survivor.tick(waveSeconds / 2)).toBe(0);
    survivor.victim();

    expect(survivor.tick(waveSeconds * 2.5)).toBe(pointsForWave(false) + 2 * pointsForWave(true));
    expect(survivor.snapshot()).toEqual({ elapsed: waveSeconds * 3, wave: 4 });
    expect(survivor.tick(waveSeconds / 2)).toBe(0);
    expect(survivor.tick(waveSeconds / 2)).toBe(pointsForWave(true));
  });

  it('keeps elapsed time and the pending reward intact after invalid deltas', () => {
    const survivor = new SurvivorModeManager();
    survivor.tick(waveSeconds / 2);
    survivor.victim();

    for (const delta of [-1, 0, NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      expect(survivor.tick(delta)).toBe(0);
      expect(survivor.snapshot()).toEqual({ elapsed: waveSeconds / 2, wave: 1 });
    }
    expect(survivor.tick(waveSeconds / 2)).toBe(pointsForWave(false));
  });
});
