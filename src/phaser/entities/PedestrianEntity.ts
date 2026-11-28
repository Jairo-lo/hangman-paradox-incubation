import type Phaser from 'phaser';
import type { GameFrame } from '../../domain/state/GameState';
import { laneY } from '../config/LaneConstants';

export class PedestrianEntity {
  private readonly sprite: Phaser.GameObjects.Sprite;
  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, 'characters', 'pedestrian-0').setOrigin(0.5, 0.96);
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
    this.sprite
      .setFrame(name + '-' + String(frame))
      .setPosition(actor.x - offset, y)
      .setDepth(Math.round(y / 14))
      .setFlipX(actor.velocity < 0)
      .setAngle(actor.hp === 0 ? 82 : actor.struck && !fracture ? 14 : 0)
      .setAlpha(actor.hp === 0 ? 0.72 : 1);
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
