import balance from '../config/balance.json';
import type { Lane, Position } from '../state/LaneMovementLogic';

export interface PursuerSnapshot extends Position {
  tracking: boolean;
}

export interface PursuerObstacle extends Position {
  readonly id: number;
  readonly kind: 'civilian' | 'imagined';
  readonly hp: number;
}

const LANE_REACTION_INITIAL = 0.55;
const LANE_REACTION_LOCKED = 0.22;
const STOP_SPEED_THRESHOLD = 40;
const STOP_SURGE_SPEED = 135;
const PRESSURE_GAP = 220;
const MAX_CATCHUP_BONUS = 140;
const CATCHUP_FACTOR = 0.45;
const ACCEL_RATE = 320;
const CIVILIAN_STUN_SECONDS = 1;
const CIVILIAN_KNOCKBACK = 70;

export class PursuerLogic {
  private state: PursuerSnapshot | null = null;
  private laneDelay = 0;
  private chaseSeconds = 0;
  private currentSpeed = 0;
  private stunSeconds = 0;
  private lastPlayerX: number | null = null;
  private readonly bumpedIds = new Set<number>();

  snapshot(): PursuerSnapshot | null {
    return this.state && { ...this.state };
  }

  reset(position?: Position): void {
    this.state = position ? { ...position, tracking: true } : null;
    this.laneDelay = 0;
    this.chaseSeconds = 0;
    this.currentSpeed = 0;
    this.stunSeconds = 0;
    this.lastPlayerX = null;
    this.bumpedIds.clear();
  }

  tick(
    seconds: number,
    player: Position,
    hidden: boolean,
    pressure: number,
    victims: number,
    obstacles: readonly PursuerObstacle[] = [],
  ): boolean {
    const state = this.state;
    if (!state) return false;
    const gap = player.x - state.x;
    const distance = Math.abs(gap);
    state.tracking = !hidden && distance <= balance.pursuit.detectionRange;
    if (!state.tracking) {
      this.laneDelay = 0;
      this.chaseSeconds = 0;
      this.currentSpeed = 0;
      this.stunSeconds = 0;
      this.lastPlayerX = null;
      return false;
    }

    const dt = seconds > 0 ? seconds : 0;
    if (this.stunSeconds > 0) {
      this.stunSeconds = Math.max(0, this.stunSeconds - dt);
      this.lastPlayerX = player.x;
      return false;
    }

    const collided = obstacles.find(
      (actor) =>
        actor.kind === 'civilian' &&
        actor.hp > 0 &&
        actor.lane === state.lane &&
        !this.bumpedIds.has(actor.id) &&
        Math.abs(actor.x - state.x) < balance.crowd.contactRadius,
    );
    if (collided) {
      this.bumpedIds.add(collided.id);
      const retreat = gap >= 0 ? -1 : 1;
      state.x += retreat * CIVILIAN_KNOCKBACK;
      this.stunSeconds = CIVILIAN_STUN_SECONDS;
      this.chaseSeconds = 0;
      this.currentSpeed = 0;
      this.laneDelay = 0;
      this.lastPlayerX = player.x;
      return false;
    }

    const playerSpeed =
      dt > 0 && this.lastPlayerX !== null ? Math.abs(player.x - this.lastPlayerX) / dt : 0;
    this.lastPlayerX = player.x;
    this.chaseSeconds += dt;

    const floorSpeed = balance.pursuit.baseSpeed + pressure * 0.6 + 12 * victims;
    const moving = playerSpeed >= STOP_SPEED_THRESHOLD;
    const catchUp =
      distance > PRESSURE_GAP
        ? Math.min(MAX_CATCHUP_BONUS, (distance - PRESSURE_GAP) * CATCHUP_FACTOR)
        : 0;
    const rawTarget = moving
      ? Math.max(balance.pursuit.baseSpeed, playerSpeed) + catchUp
      : floorSpeed + STOP_SURGE_SPEED + catchUp;
    const targetSpeed = Math.min(balance.pursuit.maxSpeed, rawTarget);

    if (this.currentSpeed === 0) {
      this.currentSpeed = Math.min(targetSpeed, balance.pursuit.baseSpeed);
    }
    const ramp = ACCEL_RATE * dt;
    this.currentSpeed =
      this.currentSpeed < targetSpeed
        ? Math.min(targetSpeed, this.currentSpeed + ramp)
        : Math.max(targetSpeed, this.currentSpeed - ramp);

    state.x += Math.sign(gap) * Math.min(distance, this.currentSpeed * dt);

    const reaction =
      this.chaseSeconds > LANE_REACTION_INITIAL ? LANE_REACTION_LOCKED : LANE_REACTION_INITIAL;
    this.laneDelay += dt;
    if (this.laneDelay >= reaction) {
      if (state.lane !== player.lane) {
        state.lane = (state.lane + Math.sign(player.lane - state.lane)) as Lane;
      }
      this.laneDelay = 0;
    }

    return (
      state.lane === player.lane && Math.abs(player.x - state.x) < balance.pursuit.captureDistance
    );
  }
}
