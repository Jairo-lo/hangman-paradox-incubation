import type Phaser from 'phaser';
import { describe, expect, it } from 'vitest';
import { PlayerSprite } from '../../src/phaser/entities/PlayerSprite';
import { laneY } from '../../src/phaser/config/LaneConstants';

describe('player lane presentation', () => {
  // REQ-02.1.2 · CA-02.1.2.1/2 · TSK-02.1.2.1/2 · TST-02.1.2.1/2
  it('keeps the visual foot on the collision lane and completes the switch animation', () => {
    expect(laneY(1) - laneY(0)).toBe(120);
    expect(laneY(2) - laneY(1)).toBe(120);
    const animations: (string | { key: string; repeat: number })[] = [];
    const sprite = {
      y: laneY(1),
      anims: { isPlaying: false, repeat: -1 },
      play(config: string | { key: string; repeat: number }) {
        animations.push(config);
        this.anims.isPlaying = true;
        this.anims.repeat = typeof config === 'string' ? -1 : config.repeat;
        return this;
      },
      setOrigin() {
        return this;
      },
      setFlipX() {
        return this;
      },
      setPosition(_x: number, y: number) {
        this.y = y;
        return this;
      },
      setDepth() {
        return this;
      },
      setAlpha() {
        return this;
      },
    };
    const scene = { add: { sprite: () => sprite } } as unknown as Phaser.Scene;
    const player = new PlayerSprite(scene);
    const state = { x: 210, lane: 0 as const, stamina: 100, running: false };

    player.update(state, 0, false);
    expect(sprite.y).toBe(laneY(0));
    expect(animations).toEqual([{ key: 'switch_lane', repeat: 0 }]);

    player.update({ ...state, x: 220, running: true }, 0, false);
    expect(animations).toHaveLength(1);
    sprite.anims.isPlaying = false;
    player.update({ ...state, x: 230, running: true }, 0, false);
    expect(animations.at(-1)).toBe('run');

    player.update({ ...state, x: 230, lane: 1 }, 0, false);
    expect(sprite.y).toBe(laneY(1));
    player.update({ ...state, x: 230, lane: 2 }, 0, false);
    expect(sprite.y).toBe(laneY(2));
  });
});
