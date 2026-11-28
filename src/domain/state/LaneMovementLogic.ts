import balance from '../config/balance.json';

export type Lane = 0 | 1 | 2;
export const lanes: readonly Lane[] = [0, 1, 2];
export type Direction = -1 | 0 | 1;
export interface Position {
  x: number;
  lane: Lane;
}
export interface MovementSnapshot extends Position {
  stamina: number;
  running: boolean;
}

export class LaneMovementLogic {
  private exhausted = false;
  private state: MovementSnapshot = { x: 0, lane: 1, stamina: 100, running: false };

  snapshot(): MovementSnapshot {
    return { ...this.state };
  }

  place(position: Position): void {
    Object.assign(this.state, position);
  }

  switchLane(direction: -1 | 1): void {
    const next = this.state.lane + direction;
    this.state.lane = lanes[Math.max(0, Math.min(next, lanes.length - 1))];
  }

  tick(
    seconds: number,
    direction: Direction,
    sprint: boolean,
    bounds: readonly [number, number],
  ): void {
    const movement = balance.movement;
    const running = sprint && direction !== 0 && !this.exhausted;
    const change = seconds * (running ? -movement.staminaDrain : movement.staminaRecovery);
    this.state.stamina = Math.max(0, Math.min(100, this.state.stamina + change));
    if (this.state.stamina === 0) this.exhausted = true;
    if (this.state.stamina >= movement.restartSprintAt) this.exhausted = false;
    this.state.running = running;
    const distance = seconds * direction * (running ? movement.run : movement.walk);
    this.state.x = Math.max(bounds[0], Math.min(bounds[1], this.state.x + distance));
  }
}
