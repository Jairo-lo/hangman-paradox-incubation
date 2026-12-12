import balance from '../config/balance.json';
import { pointsForWave } from './ScoreCalculator';

export class SurvivorModeManager {
  private elapsed = 0;
  private wave = 1;
  private clean = true;

  snapshot() {
    return { elapsed: this.elapsed, wave: this.wave };
  }

  victim(): void {
    this.clean = false;
  }

  tick(seconds: number): number {
    if (!Number.isFinite(seconds) || seconds <= 0) return 0;

    const elapsed = this.elapsed + seconds;
    const wave = Math.floor(elapsed / balance.survivor.waveSeconds) + 1;
    if (!Number.isSafeInteger(wave)) return 0;

    this.elapsed = elapsed;
    const completed = wave - this.wave;
    if (completed === 0) return 0;

    // A victim affects only the wave in progress before this tick.
    const bonus = pointsForWave(this.clean) + (completed - 1) * pointsForWave(true);
    this.wave = wave;
    this.clean = true;
    return bonus;
  }
}
