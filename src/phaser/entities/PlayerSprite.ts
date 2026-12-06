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
    const laneChanged = player.lane !== this.lastLane;
    const pose = laneChanged
      ? 'switch_lane'
      : player.running && dx !== 0
        ? 'run'
        : dx > 0
          ? 'walk_forward'
          : dx < 0
            ? 'walk_backward'
            : 'idle';
    if (dx !== 0) this.sprite.setFlipX(dx < 0);
    const finishingAction = this.sprite.anims.isPlaying && this.sprite.anims.repeat === 0;
    if (laneChanged) {
      // The logical collision lane changes immediately, so the visual foot must follow it.
      this.sprite.play({ key: 'switch_lane', repeat: 0 });
      this.pose = pose;
    } else if (pose !== this.pose && !finishingAction) {
      this.pose = pose;
      this.sprite.play(pose);
    }
    const y = laneY(player.lane);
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
