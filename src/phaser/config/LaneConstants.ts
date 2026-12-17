import type { Lane } from '../../domain/state/LaneMovementLogic';

export const WIDTH = 1920;
export const HEIGHT = 1080;
export const LANE_COUNT = 3;
export const laneY = (lane: Lane): number => 807 + lane * 120;
export const laneNumber = (lane: Lane): number => lane + 1;

/** Tiled maps store the same zero-based lane index used by the domain. */
export function laneFromIndex(value: number): Lane {
  if (!Number.isInteger(value) || value < 0 || value >= LANE_COUNT)
    throw new Error('Invalid lane index: ' + String(value));
  return value as Lane;
}
