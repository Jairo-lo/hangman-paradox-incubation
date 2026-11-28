import { lanes } from '../state/LaneMovementLogic';
import type { Lane } from '../state/LaneMovementLogic';

export class CrowdGenerator {
  constructor(private readonly random: () => number = Math.random) {}

  row(density: number, reserved: Lane): Lane[] {
    // Every formation in the current segment reserves the same continuous corridor.
    return lanes.filter((lane) => lane !== reserved && this.random() * 100 < density);
  }
}
