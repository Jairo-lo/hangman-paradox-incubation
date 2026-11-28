import type Phaser from 'phaser';
import type { MovementSnapshot } from '../../domain/state/LaneMovementLogic';
import { laneY } from '../config/LaneConstants';

export class PlayerSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private pose = '';
  private lastX = 210;
  private lastLane = 1;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(210, laneY(1), 'characters', 'idle-0').setOrigin(0.5, 0.96);
  }

  update(player: MovementSnapshot, scroll: number, hidden: boolean): void {
    const dx = player.x - this.lastX;
    const pose =
      player.lane !== this.lastLane
        ? 'switch_lane'
        : player.running && dx !== 0
          ? 'run'
          : dx > 0
            ? 'walk_forward'
            : dx < 0
              ? 'walk_backward'
              : 'idle';
    if (dx !== 0) this.sprite.setFlipX(dx < 0);
    const finishingAction =
      this.sprite.anims.isPlaying && this.sprite.anims.currentAnim?.repeat === 0;
    if (pose !== this.pose && !finishingAction) {
      this.pose = pose;
      this.sprite.play(pose);
    }
    const y = this.sprite.y + (laneY(player.lane) - this.sprite.y) * 0.28;
    this.sprite
      .setPosition(player.x - scroll, y)
      .setDepth(Math.round(y / 14))
      .setAlpha(hidden ? 0.25 : 1);
    this.lastX = player.x;
    this.lastLane = player.lane;
  }

  animate(name: 'attack_melee' | 'throw_stone' | 'hurt' | 'death'): void {
    this.sprite.play(name);
    this.pose = '';
  }
}
