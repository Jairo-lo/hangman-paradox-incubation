import type Phaser from 'phaser';
import type { GameFrame } from '../../domain/state/GameState';
import { laneY } from '../config/LaneConstants';

export class PedestrianEntity {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly healthBar: Phaser.GameObjects.Graphics;
  private hitUntil = 0;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, 'characters', 'pedestrian-0').setOrigin(0.5, 0.96);
    this.healthBar = scene.add.graphics().setDepth(125);
  }

  hit(until: number): void {
    this.hitUntil = Math.max(this.hitUntil, until);
  }

  update(
    actor: GameFrame['actors'][number],
    offset: number,
    fracture: boolean,
    seconds: number,
  ): void {
    const name = actor.kind === 'imagined' ? 'red' : fracture ? 'white' : 'pedestrian';
    const frame = actor.velocity !== 0 && actor.hp > 0 ? Math.floor(seconds * 7 + actor.id) % 4 : 0;
    const y = laneY(actor.lane);
    const maxHp = actor.maxHp ?? (actor.kind === 'civilian' ? 70 : 60);
    const ratio = Math.max(0, Math.min(1, actor.hp / maxHp));
    this.sprite
      .setFrame(name + '-' + String(frame))
      .setPosition(actor.x - offset, y)
      .setDepth(Math.round(y / 14))
      .setFlipX(actor.velocity < 0)
      .setAngle(actor.hp === 0 ? 82 : actor.struck && !fracture ? 14 : 0)
      .setAlpha(actor.hp === 0 ? 0.72 : 1);
    const tintable = this.sprite as unknown as {
      setTintFill?: (color: number) => void;
      clearTint?: () => void;
    };
    if (this.hitUntil > seconds) tintable.setTintFill?.(0xffffff);
    else tintable.clearTint?.();
    this.healthBar.clear();
    this.healthBar.fillStyle(0x2a121a, 0.9).fillRect(actor.x - offset - 46, y - 232, 92, 8);
    this.healthBar
      .fillStyle(actor.kind === 'imagined' ? 0xec6076 : 0xe3b878, 0.95)
      .fillRect(actor.x - offset - 44, y - 230, 88 * ratio, 4);
    const visibility = this.healthBar as unknown as { setVisible?: (value: boolean) => void };
    visibility.setVisible?.(actor.hp > 0);
  }

  destroy(): void {
    this.sprite.destroy();
    this.healthBar.destroy();
  }
}
