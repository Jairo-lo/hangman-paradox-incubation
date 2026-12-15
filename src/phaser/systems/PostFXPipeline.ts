import type Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config/LaneConstants';

export interface PostFXSnapshot {
  readonly fractured: boolean;
  readonly strength: number;
  readonly veilAlpha: number;
  readonly edgeAlpha: number;
  readonly leftFleckAlpha: number;
  readonly rightFleckAlpha: number;
  readonly reduceShake: boolean;
  readonly reduceFlashes: boolean;
}

const STANDARD_PROFILE = {
  rate: 7,
  veilMaxAlpha: 0.115,
  edgeBaseAlpha: 0.28,
  edgeFractureBoost: 0.14,
  leftFleckMaxAlpha: 0.18,
  rightFleckMaxAlpha: 0.17,
} as const;

const REDUCED_FLASH_PROFILE = {
  rate: 3,
  veilMaxAlpha: 0.065,
  edgeBaseAlpha: 0.28,
  edgeFractureBoost: 0.06,
  leftFleckMaxAlpha: 0.08,
  rightFleckMaxAlpha: 0.075,
} as const;

const TRANSITION_SHAKE_MS = 230;
const TRANSITION_SHAKE_INTENSITY = 0.0036;
const TOP_EDGE_HEIGHT = 87;
const BOTTOM_EDGE_HEIGHT = 57;
const FLECK_WIDTH = 13;

export class PostFXPipeline {
  private strength = 0;
  private previous = false;
  private lastSnapshot: PostFXSnapshot = {
    fractured: false,
    strength: 0,
    veilAlpha: 0,
    edgeAlpha: STANDARD_PROFILE.edgeBaseAlpha,
    leftFleckAlpha: 0,
    rightFleckAlpha: 0,
    reduceShake: false,
    reduceFlashes: false,
  };
  private readonly veil: Phaser.GameObjects.Rectangle;
  private readonly edges: Phaser.GameObjects.Graphics;
  private readonly flecks: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.veil = scene.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x6a2ca8, 0)
      .setDepth(110);
    this.edges = scene.add.graphics().setDepth(108);
    this.flecks = scene.add.graphics().setDepth(104);
  }

  snapshot(): PostFXSnapshot {
    return { ...this.lastSnapshot };
  }

  render(
    fractured: boolean,
    seconds: number,
    reduceShake: boolean,
    reduceFlashes: boolean,
  ): number {
    const dt = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
    const profile = reduceFlashes ? REDUCED_FLASH_PROFILE : STANDARD_PROFILE;
    const target = fractured ? 1 : 0;
    this.strength = Math.max(
      0,
      Math.min(1, this.strength + (target - this.strength) * Math.min(1, dt * profile.rate)),
    );
    if (fractured !== this.previous && !reduceShake) {
      this.scene.cameras.main.shake(TRANSITION_SHAKE_MS, TRANSITION_SHAKE_INTENSITY);
    }
    this.previous = fractured;

    const veilAlpha = this.strength * profile.veilMaxAlpha;
    const edgeAlpha = profile.edgeBaseAlpha + this.strength * profile.edgeFractureBoost;
    const leftFleckAlpha = this.strength * profile.leftFleckMaxAlpha;
    const rightFleckAlpha = this.strength * profile.rightFleckMaxAlpha;

    this.veil.setFillStyle(0x7b38a3, veilAlpha);
    this.edges
      .clear()
      .fillStyle(0x120c23, edgeAlpha)
      .fillRect(0, 0, WIDTH, TOP_EDGE_HEIGHT)
      .fillRect(0, HEIGHT - BOTTOM_EDGE_HEIGHT, WIDTH, BOTTOM_EDGE_HEIGHT);
    this.flecks
      .clear()
      .fillStyle(0x7f45a7, leftFleckAlpha)
      .fillRect(0, 0, FLECK_WIDTH, HEIGHT)
      .fillStyle(0xa7468c, rightFleckAlpha)
      .fillRect(WIDTH - FLECK_WIDTH, 0, FLECK_WIDTH, HEIGHT);

    this.lastSnapshot = {
      fractured,
      strength: this.strength,
      veilAlpha,
      edgeAlpha,
      leftFleckAlpha,
      rightFleckAlpha,
      reduceShake,
      reduceFlashes,
    };
    return this.strength;
  }
}
