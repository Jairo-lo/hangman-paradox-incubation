import type Phaser from 'phaser';
import type { GameFrame } from '../../domain/state/GameState';
import { laneY } from '../config/LaneConstants';

const policeHeight = 208;

export class PursuerEntity {
  private readonly sprite: Phaser.GameObjects.Sprite;
  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, 'police-idle').setOrigin(0.5, 0.96);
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
    const frame = state.tracking ? Math.floor(seconds * 8) % 4 : 0;
    if (fracture) {
      this.sprite.setTexture('characters', 'shadow-' + String(frame)).setScale(1);
    } else {
      this.sprite.setTexture(frame % 2 === 0 ? 'police-idle' : 'police-step');
      this.sprite.setScale(policeHeight / this.sprite.height);
    }
    const y = laneY(state.lane);
    this.sprite
      .setPosition(state.x - offset, y)
      .setFlipX(fracture ? playerX < state.x : playerX > state.x)
      .setDepth(Math.round(y / 14) + 1);
  }
}
