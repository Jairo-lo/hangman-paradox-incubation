import { describe, expect, it } from 'vitest';
import { crowdInterval, CrowdGenerator } from '../../src/domain/ai/CrowdGenerator';
import balance from '../../src/domain/config/balance.json';
import { lanes } from '../../src/domain/state/LaneMovementLogic';
import type { Lane } from '../../src/domain/state/LaneMovementLogic';

describe('crowd formation planning', () => {
  // TST-04.1.3.1: verify reproducible variety and occupancy over whole segments.
  it.each([1, 17, 42, 99])('visits all three lanes with an open corridor (seed %i)', (seed) => {
    function seededGenerator() {
      let randomState = seed;
      return new CrowdGenerator(() => {
        randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
        return randomState / 2 ** 32;
      });
    }
    for (const density of [23, 96]) {
      const legacy = seededGenerator();
      const crowd = seededGenerator();
      const legacyLanes = new Set(Array.from({ length: 15 }, () => legacy.row(density, 0)).flat());
      expect(legacyLanes.has(0)).toBe(false);

      const visited = new Set<Lane>();
      for (let i = 0; i < 15; i += 1) {
        const reserved = crowd.nextReserved(density);
        const formation = crowd.formation(density, reserved);
        expect(formation.length).toBeGreaterThanOrEqual(1);
        expect(formation.length).toBeLessThanOrEqual(2);
        expect(formation).not.toContain(reserved);
        formation.forEach((lane) => visited.add(lane));
      }
      expect([...visited].sort()).toEqual(lanes);
    }
  });

  it('alternates single pedestrians between the occupied lanes of a segment', () => {
    const crowd = new CrowdGenerator(() => 0.99);
    expect(crowd.formation(23, 0)).toEqual([1]);
    expect(crowd.formation(23, 0)).toEqual([2]);
  });

  // TST-04.1.3.3: assert both modes start at a gentler cadence and retain a floor.
  it('accelerates as density and wave increase, up to the interval limit', () => {
    expect(crowdInterval(88, 1)).toBeLessThan(crowdInterval(23, 1));
    expect(crowdInterval(23, 8)).toBeLessThan(crowdInterval(23, 1));
    expect(crowdInterval(96, 90)).toBe(balance.crowd.minimumInterval);
  });
});
