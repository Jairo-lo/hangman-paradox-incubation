export type RealityState = 'normal' | 'fracture';

export interface RealitySnapshot {
  value: number;
  reality: RealityState;
  fractures: number;
  cooldown: number;
  remaining: number;
}
