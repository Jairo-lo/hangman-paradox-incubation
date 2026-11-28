import balance from '../config/balance.json';
import type { Position } from '../state/LaneMovementLogic';

export interface PursuerSnapshot extends Position {
  tracking: boolean;
}

export class PursuerLogic {
  private state: PursuerSnapshot | null = null;
  private laneDelay = 0;

  snapshot(): PursuerSnapshot | null {
    return this.state && { ...this.state };
  }

  reset(position?: Position): void {
    this.state = position ? { ...position, tracking: true } : null;
    this.laneDelay = 0;
  }

  tick(
    seconds: number,
    player: Position,
    hidden: boolean,
    pressure: number,
    victims: number,
  ): boolean {
    const state = this.state;
    if (!state) return false;
    const gap = player.x - state.x;
    state.tracking = !hidden && Math.abs(gap) <= balance.pursuit.detectionRange;
    if (!state.tracking) return false;
    const speed = Math.min(
      balance.pursuit.maxSpeed,
      balance.pursuit.baseSpeed + pressure + 12 * victims,
    );
    state.x += Math.sign(gap) * Math.min(Math.abs(gap), speed * seconds);
    this.laneDelay += seconds;
    if (this.laneDelay >= 0.7) {
      state.lane = player.lane;
      this.laneDelay = 0;
    }
    return (
      state.lane === player.lane && Math.abs(player.x - state.x) < balance.pursuit.captureDistance
    );
  }
}
