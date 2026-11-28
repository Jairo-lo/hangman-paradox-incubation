import type Phaser from 'phaser';

export class PostFXPipeline {
  private strength = 0;
  private previous = false;
  private readonly veil: Phaser.GameObjects.Rectangle;
  private readonly edges: Phaser.GameObjects.Graphics;
  private readonly flecks: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.veil = scene.add.rectangle(960, 540, 1920, 1080, 0x6a2ca8, 0).setDepth(110);
    this.edges = scene.add.graphics().setDepth(108);
    this.flecks = scene.add.graphics().setDepth(104);
  }

  render(
    fractured: boolean,
    seconds: number,
    reduceShake: boolean,
    reduceFlashes: boolean,
  ): number {
    const target = fractured ? 1 : 0;
    this.strength += (target - this.strength) * Math.min(1, seconds * (reduceFlashes ? 3 : 7));
    if (fractured !== this.previous && !reduceShake) this.scene.cameras.main.shake(230, 0.0036);
    this.previous = fractured;
    this.veil.setFillStyle(0x7b38a3, this.strength * 0.115);
    this.edges
      .clear()
      .fillStyle(0x120c23, 0.34)
      .fillRect(0, 0, 1920, 87)
      .fillRect(0, 1023, 1920, 57);
    this.flecks
      .clear()
      .fillStyle(0x7f45a7, this.strength * 0.18)
      .fillRect(0, 0, 13, 1080)
      .fillStyle(0xa7468c, this.strength * 0.17)
      .fillRect(1907, 0, 13, 1080);
    return this.strength;
  }
}
