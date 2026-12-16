import type Phaser from 'phaser';
import type { GameFrame } from '../../domain/state/GameState';
import { laneY } from '../config/LaneConstants';

const iconKeys = new Set(['calmer', 'bottle', 'branch', 'stone', 'axe']);
export const TV_STORE_Y = 440;
export const TV_STORE_FRAMES = ['tv-store-1', 'tv-store-2', 'tv-store-3'] as const;

export function tvFrameKey(seconds: number): (typeof TV_STORE_FRAMES)[number] {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  return TV_STORE_FRAMES[Math.floor(safeSeconds * 5) % TV_STORE_FRAMES.length];
}

export class InteractableItems {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly items = new Map<number, Phaser.GameObjects.Image>();
  private readonly tvs = new Map<number, Phaser.GameObjects.Image>();
  private readonly labels = new Map<number, Phaser.GameObjects.Text>();

  constructor(private readonly scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(9);
  }

  draw(frame: GameFrame, scroll: number, visualTime = 0, fractureBlend = 0): void {
    const g = this.graphics.clear();
    for (const item of this.items.values()) item.setVisible(false);
    for (const tv of this.tvs.values()) tv.setVisible(false);
    for (const label of this.labels.values()) label.setVisible(false);
    for (const marker of frame.markers) {
      const x = marker.x - scroll;
      const y = laneY(marker.lane);
      const margin = marker.kind === 'tv' ? 900 : 220;
      if (x < -margin || x > 1920 + margin) continue;
      switch (marker.kind) {
        case 'lamp':
          g.fillStyle(0xc8b680, 0.12).fillTriangle(x + 82, 302, x - 240, y + 15, x + 327, y + 15);
          g.fillStyle(0x151c27)
            .fillRect(x + 125, 306, 14, y - 307)
            .fillRect(x + 72, 301, 67, 12);
          g.fillStyle(0xded09a).fillEllipse(x + 76, 316, 65, 14);
          break;
        case 'tv': {
          const texture = tvFrameKey(visualTime);
          let tv = this.tvs.get(marker.id);
          if (!tv) {
            tv = this.scene.add.image(x, TV_STORE_Y, texture).setOrigin(0.5, 0.5).setDepth(-8);
            this.tvs.set(marker.id, tv);
          }
          if (tv.texture.key !== texture) tv.setTexture(texture);
          tv.setPosition(x, TV_STORE_Y)
            .setAlpha(Math.max(0, 1 - fractureBlend))
            .setVisible(true);
          break;
        }
        case 'tutorial':
          if (frame.tutorial === 'collision')
            g.fillStyle(0xf7c291).fillTriangle(x, y - 225, x - 12, y - 245, x + 12, y - 245);
          break;
        case 'exit':
        case 'door':
        case 'elevator':
        case 'stairs': {
          const wide = marker.kind === 'elevator' ? 145 : marker.kind === 'stairs' ? 133 : 86;
          const opened =
            marker.state === 'occupied' || (marker.kind === 'elevator' && frame.elevatorOpen);
          const top = marker.kind === 'exit' ? 434 : 500;
          g.fillStyle(0x242c34).fillRect(x - wide - 9, top - 11, wide * 2 + 18, 735 - top);
          g.fillStyle(opened ? 0x10151e : 0x41505a).fillRect(x - wide, top, wide * 2, 719 - top);
          g.lineStyle(3, 0x75808a, 0.65).strokeRect(x - wide + 3, top + 3, wide * 2 - 6, 709 - top);
          if (marker.kind === 'stairs') {
            for (let j = 0; j < 10; j++)
              g.fillStyle(0x879195, 0.54).fillRect(
                x - wide + 12 + j * 8,
                704 - j * 17,
                wide * 2 - 24 - j * 8,
                3,
              );
          } else {
            g.fillStyle(
              marker.state === 'closed' && marker.kind === 'door' ? 0xb66d72 : 0x93c6b4,
            ).fillCircle(x + wide - 14, 617, 5);
            g.fillStyle(0x233039).fillRect(x - 2, top + 4, 4, 710 - top);
          }
          if (marker.label) {
            let label = this.labels.get(marker.id);
            if (!label) {
              label = this.scene.add
                .text(0, 0, String(marker.label), {
                  fontFamily: 'monospace',
                  fontSize: '29px',
                  color: '#d0d8cf',
                })
                .setOrigin(0.5)
                .setDepth(10);
              this.labels.set(marker.id, label);
            }
            label.setPosition(x, top + 35).setVisible(true);
          }
          break;
        }
        case 'drawer':
          break;
        default:
          if (!iconKeys.has(marker.kind)) break;
          if (!this.items.has(marker.id))
            this.items.set(marker.id, this.scene.add.image(x, y - 21, marker.kind).setDepth(46));
          this.items
            .get(marker.id)
            ?.setPosition(x, y - 21)
            .setVisible(true);
      }
    }
    if (this.items.size > 64) {
      for (const [id, item] of this.items)
        if (!item.visible) {
          item.destroy();
          this.items.delete(id);
        }
    }
  }
}
