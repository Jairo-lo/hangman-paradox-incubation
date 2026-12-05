import balance from '../config/balance.json';
import type { RealitySnapshot } from './RealityState';

const settings = balance.instability;

export class InstabilityManager {
  private state: RealitySnapshot = {
    value: 0,
    reality: 'normal',
    fractures: 0,
    cooldown: 0,
    remaining: 0,
  };

  snapshot(): RealitySnapshot {
    return { ...this.state };
  }

  restore(state: RealitySnapshot): void {
    this.state = { ...state };
  }

  collide(force = false): void {
    this.increase(settings.collision);
    if (force && this.state.cooldown === 0) this.fracture();
  }

  defeatCivilian(): void {
    this.increase(settings.civilian);
  }

  calm(): void {
    this.state.value = Math.max(0, this.state.value - settings.calmer);
  }

  tick(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    if (this.state.reality === 'fracture') {
      this.state.remaining = Math.max(0, this.state.remaining - seconds);
      if (this.state.remaining === 0) {
        this.state.reality = 'normal';
        this.state.value = settings.recovery;
        this.state.cooldown = settings.cooldownSeconds;
      }
      return;
    }
    this.state.cooldown = Math.max(0, this.state.cooldown - seconds);
    if (this.state.cooldown === 0 && this.state.value >= settings.threshold) this.fracture();
  }

  difficulty() {
    const index = Math.max(0, Math.min(this.state.fractures, balance.difficulty.length - 1));
    return { ...balance.difficulty[index] };
  }

  private increase(delta: number): void {
    this.state.value = Math.min(settings.threshold, this.state.value + delta);
    if (this.state.value >= settings.threshold && this.state.cooldown === 0) this.fracture();
  }

  private fracture(): void {
    if (this.state.reality === 'fracture') return;
    this.state = {
      value: settings.threshold,
      reality: 'fracture',
      fractures: this.state.fractures + 1,
      cooldown: 0,
      remaining: settings.fractureSeconds,
    };
  }
}
