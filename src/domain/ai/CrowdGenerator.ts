import balance from '../config/balance.json';
import { lanes } from '../state/LaneMovementLogic';
import type { Lane } from '../state/LaneMovementLogic';

const settings = balance.crowd;
const basePedestrianSpeed = 45;
const maxWaveSpeedBonus = 55;
const maxClosingSpeed =
  balance.movement.run +
  basePedestrianSpeed +
  Math.max(...balance.difficulty.map(({ speed }) => speed)) +
  maxWaveSpeedBonus;

export function crowdSpeed(speed: number, wave: number): number {
  return basePedestrianSpeed + speed + Math.min(maxWaveSpeedBonus, wave * 3);
}

export function crowdInterval(density: number, wave: number): number {
  return Math.max(
    settings.minimumInterval,
    settings.initialInterval -
      density * settings.densityIntervalFactor -
      (wave - 1) * settings.waveIntervalFactor,
  );
}

export class CrowdGenerator {
  private reserved: Lane = 0;
  private previousReserved: Lane = 0;
  private rowsInSegment = 0;

  constructor(private readonly random: () => number = Math.random) {}

  row(density: number, reserved: Lane): Lane[] {
    // Every formation in the current segment reserves the same continuous corridor.
    return lanes.filter((lane) => lane !== reserved && this.random() * 100 < density);
  }

  nextReserved(density: number): Lane {
    if (this.rowsInSegment < settings.formationsPerSegment) return this.reserved;
    if (this.reserved === 0) return 1;
    if (this.reserved === 2) return density >= settings.wideTransitionDensity ? 0 : 1;
    return this.previousReserved === 2 ? 0 : 2;
  }

  minimumGap(nextReserved: Lane): number {
    const laneChanges = Math.abs(nextReserved - this.reserved);
    const clearDistance = 2 * settings.contactRadius;
    if (laneChanges === 0) return clearDistance;

    // Measure time between collision bounds, using the fastest possible approach.
    const transitionSeconds = settings.reactionSeconds + laneChanges * settings.secondsPerLane;
    return clearDistance + maxClosingSpeed * transitionSeconds;
  }

  formation(density: number, reserved: Lane): Lane[] {
    if (reserved !== this.reserved) {
      this.previousReserved = this.reserved;
      this.reserved = reserved;
      this.rowsInSegment = 0;
    }
    const available = lanes.filter((lane) => lane !== reserved);
    const single = available[this.rowsInSegment % available.length];
    this.rowsInSegment += 1;
    return this.random() * 100 < density ? available : [single];
  }
}
