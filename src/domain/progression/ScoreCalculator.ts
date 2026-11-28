import balance from '../config/balance.json';

export type ScoreAction = 'evade' | 'red' | 'civilian';
export function pointsFor(action: ScoreAction, survivor: boolean): number {
  if (action === 'red' || survivor) return balance.score[action];
  return 0;
}

export function pointsForWave(clean: boolean): number {
  return balance.score.wave + (clean ? balance.score.cleanWave : 0);
}
