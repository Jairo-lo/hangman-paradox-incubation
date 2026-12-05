import type { Lane } from '../../domain/state/LaneMovementLogic';

export const WIDTH = 1920;
export const HEIGHT = 1080;
export const laneY = (lane: Lane) => 807 + lane * 120;
