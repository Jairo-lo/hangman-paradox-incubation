import type Phaser from 'phaser';
import type { GameFrame } from '../../domain/state/GameState';
import { laneY } from '../config/LaneConstants';

export class PursuerEntity {
  private readonly sprite: Phaser.GameObjects.Sprite;
  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, 'characters', 'police-0').setOrigin(0.5, 0.96);
  }

  update(
    state: GameFrame['pursuer'],
    offset: number,
    fracture: boolean,
    seconds: number,
    playerX: number,
  ): void {
    this.sprite.setVisible(Boolean(state));
    if (!state) return;
    const name = fracture ? 'shadow' : 'police';
    const frame = state.tracking ? Math.floor(seconds * 8) % 4 : 0;
    const y = laneY(state.lane);
    this.sprite
      .setFrame(name + '-' + String(frame))
      .setPosition(state.x - offset, y)
      .setFlipX(playerX < state.x)
      .setDepth(Math.round(y / 14) + 1);
  }
}
