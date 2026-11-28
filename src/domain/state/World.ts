import type { Pickup } from '../combat/InventorySystem';
import type { Stage } from '../progression/LevelFlow';
import type { Lane } from './LaneMovementLogic';

export type WorldStage = Extract<Stage, 'street' | 'building' | 'apartment' | 'survivor'>;
export type MarkerKind =
  | Pickup
  | 'lamp'
  | 'tv'
  | 'tutorial'
  | 'exit'
  | 'stairs'
  | 'door'
  | 'elevator'
  | 'drawer';
export interface Marker {
  id: number;
  kind: MarkerKind;
  x: number;
  lane: Lane;
  floor: number;
  label: number;
  available: boolean;
}
export interface Area {
  length: number;
  markers: readonly Marker[];
  floors: number;
}
export type World = Record<WorldStage, Area>;
export function isWorldStage(stage: Stage): stage is WorldStage {
  return (
    stage === 'street' || stage === 'building' || stage === 'apartment' || stage === 'survivor'
  );
}
