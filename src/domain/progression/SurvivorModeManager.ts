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
    this.elapsed += seconds;
    let bonus = 0;
    while (this.elapsed >= this.wave * balance.survivor.waveSeconds) {
      bonus += pointsForWave(this.clean);
      this.wave += 1;
      this.clean = true;
    }
    return bonus;
  }
}
