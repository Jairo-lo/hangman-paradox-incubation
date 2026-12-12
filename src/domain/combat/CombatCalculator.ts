import balance from '../config/balance.json';
import type { Weapon } from './InventorySystem';
import type { Position } from '../state/LaneMovementLogic';
import type { RealityState } from '../state/RealityState';

export interface CombatTarget extends Position {
  id: number;
  hp: number;
  kind: 'civilian' | 'imagined';
}

export interface Strike<T extends CombatTarget> {
  target: T;
  remaining: number;
}

export function resolveStrike<T extends CombatTarget>(
  reality: RealityState,
  weapon: Weapon | null,
  player: Position,
  pointerX: number,
  targets: readonly T[],
): Strike<T> | null {
  if (reality === 'normal' || weapon === null) return null;
  const { range, damage } = balance.weapons[weapon];
  const heading = Math.sign(pointerX - player.x);
  if (heading === 0) return null;
  const target = targets
    .filter(
      (entity) =>
        entity.hp > 0 &&
        entity.lane === player.lane &&
        Math.abs(entity.x - player.x) <= range &&
        (entity.x - player.x) * heading >= 0,
    )
    .sort((left, right) => Math.abs(left.x - pointerX) - Math.abs(right.x - pointerX))
    .at(0);
  return target ? { target, remaining: Math.max(0, target.hp - damage) } : null;
}
