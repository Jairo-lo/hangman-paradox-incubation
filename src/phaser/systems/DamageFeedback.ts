import Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config/LaneConstants';

interface FloatingNumber {
  readonly text: Phaser.GameObjects.Text;
  age: number;
  readonly duration: number;
  readonly x: number;
  readonly y: number;
}

interface Burst {
  readonly x: number;
  readonly y: number;
  age: number;
  readonly duration: number;
  readonly color: number;
  readonly vectors: readonly [number, number][];
}

interface ShotTrace {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  age: number;
}

/** Small, texture-free combat feedback layer shared by world combat and the shooter. */
export class DamageFeedback {
  private readonly numbers: FloatingNumber[] = [];
  private readonly bursts: Burst[] = [];
  private readonly shots: ShotTrace[] = [];
  private readonly particles: Phaser.GameObjects.Graphics;
  private readonly damageFlash: Phaser.GameObjects.Rectangle;
  private flashAge = 1;

  constructor(private readonly scene: Phaser.Scene) {
    this.particles = scene.add.graphics().setDepth(146);
    this.damageFlash = scene.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0xc52f49, 0)
      .setDepth(145);
  }

  enemyDamage(x: number, y: number, amount: number): void {
    this.addNumber(x, y - 55, '-' + String(Math.max(0, Math.round(amount))), '#ffd19a');
    this.addBurst(x, y - 28, 0xff9d78);
  }

  playerDamage(
    x: number,
    y: number,
    amount: number,
    reduceShake: boolean,
    reduceFlashes: boolean,
  ): void {
    this.addNumber(x, y - 120, '-' + String(Math.max(0, Math.round(amount))), '#ff788b');
    this.addBurst(x, y - 80, 0xff4f6e);
    if (!reduceFlashes) this.flashAge = 0;
    if (!reduceShake) this.scene.cameras.main.shake(180, 0.004);
  }

  shot(x1: number, y1: number, x2: number, y2: number): void {
    this.shots.push({ x1, y1, x2, y2, age: 0 });
  }

  update(seconds: number): void {
    const dt = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
    this.flashAge += dt;
    this.damageFlash.setAlpha(
      this.flashAge < 0.32 ? Math.max(0, 0.34 * (1 - this.flashAge / 0.32)) : 0,
    );

    for (const item of this.numbers) {
      item.age += dt;
      item.text.setPosition(item.x, item.y - item.age * 72);
      item.text.setAlpha(Math.max(0, 1 - item.age / item.duration));
      item.text.setScale(1 + Math.min(0.12, item.age * 0.6));
    }
    for (const burst of this.bursts) burst.age += dt;
    for (const shot of this.shots) shot.age += dt;

    this.particles.clear();
    for (const burst of this.bursts) {
      const progress = Math.min(1, burst.age / burst.duration);
      const alpha = Math.max(0, 1 - progress);
      const radius = 8 + progress * 32;
      this.particles.fillStyle(burst.color, alpha);
      for (const [dx, dy] of burst.vectors)
        this.particles.fillCircle(burst.x + dx * radius, burst.y + dy * radius, 3 * alpha + 1);
    }
    for (const shot of this.shots) {
      const alpha = Math.max(0, 1 - shot.age / 0.09);
      this.particles.lineStyle(5, 0xffe6a6, alpha);
      this.particles.lineBetween(shot.x1, shot.y1, shot.x2, shot.y2);
      this.particles.fillStyle(0xffffff, alpha);
      this.particles.fillCircle(shot.x1, shot.y1, 7 * alpha);
    }

    this.prune(
      this.numbers,
      (item) => item.age >= item.duration,
      (item) => {
        item.text.destroy();
      },
    );
    this.prune(this.bursts, (item) => item.age >= item.duration);
    this.prune(this.shots, (item) => item.age >= 0.09);
  }

  destroy(): void {
    for (const item of this.numbers) item.text.destroy();
    this.particles.destroy();
    this.damageFlash.destroy();
    this.numbers.length = 0;
    this.bursts.length = 0;
    this.shots.length = 0;
  }

  private addNumber(x: number, y: number, value: string, color: string): void {
    const text = this.scene.add
      .text(x, y, value, {
        color,
        fontFamily: 'Consolas, monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        stroke: '#170d17',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(150);
    this.numbers.push({ text, age: 0, duration: 0.82, x, y });
  }

  private addBurst(x: number, y: number, color: number): void {
    const vectors = Array.from({ length: 8 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 8;
      return [Math.cos(angle), Math.sin(angle)] as [number, number];
    });
    this.bursts.push({ x, y, age: 0, duration: 0.28, color, vectors });
  }

  private prune<T>(items: T[], expired: (item: T) => boolean, dispose?: (item: T) => void): void {
    for (let index = items.length - 1; index >= 0; index -= 1) {
      const item = items[index];
      if (!expired(item)) continue;
      dispose?.(item);
      items.splice(index, 1);
    }
  }
}
