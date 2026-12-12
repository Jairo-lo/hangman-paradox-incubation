import balance from '../config/balance.json';

const settings = balance.shooter;
export const shooterHitRadius = (ttl: number): number => 85 + ttl * 7;
const portals = [
  { x: 425, y: 505 },
  { x: 960, y: 415 },
  { x: 1500, y: 570 },
];
export interface ShooterTarget {
  id: number;
  x: number;
  y: number;
  ttl: number;
}
export interface ShooterSnapshot {
  wave: number;
  life: number;
  hits: number;
  targets: ShooterTarget[];
  result: 'playing' | 'won' | 'lost';
}

export class ShooterWaveLogic {
  private state: ShooterSnapshot = { wave: 1, life: 100, hits: 0, targets: [], result: 'playing' };
  private remaining = settings.waves[0];
  private countdown = 0.5;
  private serial = 0;

  snapshot(): ShooterSnapshot {
    return { ...this.state, targets: this.state.targets.map((target) => ({ ...target })) };
  }

  fire(x: number, y: number): boolean {
    if (this.state.result !== 'playing') return false;
    const hit = this.state.targets.findIndex(
      (target) => Math.hypot(x - target.x, y - target.y) <= shooterHitRadius(target.ttl),
    );
    if (hit < 0) return false;
    this.state.targets.splice(hit, 1);
    this.state.hits += 1;
    return true;
  }

  tick(seconds: number): void {
    if (this.state.result !== 'playing') return;
    for (const target of this.state.targets) target.ttl -= seconds;
    const active = this.state.targets.filter((target) => target.ttl > 0);
    this.state.life = Math.max(
      0,
      this.state.life - (this.state.targets.length - active.length) * settings.missDamage,
    );
    this.state.targets = active;
    if (this.state.life === 0) {
      this.state.result = 'lost';
      return;
    }
    if (this.remaining === 0 && active.length === 0) {
      if (this.state.wave === settings.waves.length) {
        this.state.result = 'won';
        return;
      }
      this.remaining = settings.waves[this.state.wave++];
      this.countdown = 1.4;
    }
    this.countdown -= seconds;
    if (this.remaining > 0 && this.countdown <= 0) {
      const id = this.serial++;
      const slot = portals[id % portals.length];
      this.state.targets.push({
        id,
        x: slot.x,
        y: slot.y + ((id % 3) - 1) * 28,
        ttl: settings.targetSeconds,
      });
      this.remaining -= 1;
      this.countdown = settings.spawnSeconds;
    }
  }
}
