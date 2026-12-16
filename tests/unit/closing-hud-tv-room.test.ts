import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import streetMap from '../../public/assets/tilemaps/street.json';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';
import { GameState } from '../../src/domain/state/GameState';
import type { GameEvents, GameFrame } from '../../src/domain/state/GameState';
import type { World } from '../../src/domain/state/World';
import {
  InteractableItems,
  TV_STORE_FRAMES,
  TV_STORE_Y,
  tvFrameKey,
} from '../../src/phaser/entities/InteractableItem';
import {
  APARTMENT_NORMAL_LAYOUT,
  APARTMENT_PSYCHOSIS_LAYOUT,
  SHOOTER_DIALOGUE_POS,
} from '../../src/phaser/config/RoomLayout';
import { UIScene } from '../../src/phaser/scenes/UIScene';
import { locales } from '../../src/phaser/systems/i18n';

function pngSize(filePath: string): [number, number] {
  const bytes = readFileSync(filePath);
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

function makeFrame(overrides: Partial<GameFrame> = {}): GameFrame {
  return {
    stage: 'street',
    mode: 'story',
    life: 100,
    victims: 0,
    points: 0,
    player: { x: 400, lane: 1, stamina: 100, running: false },
    reality: { value: 0, reality: 'normal', fractures: 0, cooldown: 0, remaining: 0 },
    inventory: { weapon: 'bottle', durability: 3, calmers: 1 },
    floor: 0,
    floors: 1,
    hidden: false,
    remaining: 300,
    elapsed: 0,
    wave: 1,
    markers: [],
    nearby: null,
    actors: [],
    pursuer: null,
    shooter: { wave: 1, hits: 0, life: 100, targets: [], result: 'playing' },
    length: 15360,
    tutorial: 'collision',
    outcome: null,
    elevatorOpen: false,
    ...overrides,
  };
}

describe('closing tasks: transient HUD, animated TV and Level 3 room composition', () => {
  // Trazabilidad de la suite. EP-03 · FT-03.3 · REQ-03.3.1 · CA-03.3.1.1 · TSK-03.3.1.1 · TST-03.3.1.1
  // Trazabilidad de la suite. EP-03 · FT-03.3 · REQ-03.3.2 · CA-03.3.2.1 · TSK-03.3.2.1 · TST-03.3.2.1
  // Trazabilidad de la suite. EP-05 · FT-05.4 · REQ-05.4.1 · CA-05.4.1.1 · TSK-05.4.1.1 · TST-05.4.1.1

  // Trazabilidad del caso. REQ-03.3.1 · CA-03.3.1.1 · TSK-03.3.1.1 · TST-03.3.1.1
  it('shows controls, stage names, police notice and drawer objective once and hides them cleanly', () => {
    const hud = new UIScene();
    hud.render(makeFrame({ stage: 'street', elapsed: 0, tutorial: 'collision' }), locales.es);

    const controls = hud.root.querySelector<HTMLElement>('.hud-controls');
    const stageLabel = hud.root.querySelector<HTMLElement>('.stage-label');
    const mission = hud.root.querySelector<HTMLElement>('.mission');
    expect(controls?.hidden).toBe(false);
    expect(controls?.textContent).toContain(locales.es.controls.actions.move);
    expect(stageLabel?.hidden).toBe(false);
    expect(stageLabel?.textContent).toBe(locales.es.stage.street);
    expect(stageLabel?.textContent).not.toContain(locales.es.hud.normal);
    expect(mission?.hidden).toBe(true);
    expect(hud.root.textContent).not.toContain(locales.es.objective.collision);
    expect(hud.root.textContent).not.toContain(locales.es.objective.survive);

    // After 6s both stage label and controls disappear while life, timer and weapon stay visible.
    hud.render(makeFrame({ stage: 'street', elapsed: 6.5, tutorial: 'survive' }), locales.es);
    expect(controls?.hidden).toBe(true);
    expect(stageLabel?.hidden).toBe(true);
    expect(mission?.hidden).toBe(true);
    expect(hud.root.textContent).toContain('Vida100');
    expect(hud.root.textContent).toContain('05:00');
    expect(hud.root.textContent).toContain('Botella ×3');

    // Entering building shows the police warning once with the required text, then hides permanently.
    hud.render(
      makeFrame({ stage: 'building', floor: 0, floors: 3, elapsed: 0, remaining: 240 }),
      locales.es,
    );
    expect(stageLabel?.hidden).toBe(false);
    expect(stageLabel?.textContent).toBe(locales.es.stage.building);
    expect(mission?.hidden).toBe(false);
    expect(mission?.textContent).toBe(
      'La policía está cerca, corre con Shift y usa las puertas disponibles para esquivar a las personas',
    );
    expect(controls?.hidden).toBe(true);

    hud.render(
      makeFrame({ stage: 'building', floor: 1, floors: 3, elapsed: 6.2, remaining: 234 }),
      locales.es,
    );
    expect(stageLabel?.hidden).toBe(true);
    expect(mission?.hidden).toBe(true);

    // Entering apartment shows drawer objective once in EN as well, then hides automatically.
    hud.render(makeFrame({ stage: 'apartment', elapsed: 0, remaining: null }), locales.en);
    expect(mission?.hidden).toBe(false);
    expect(mission?.textContent).toBe(locales.en.objective.apartment);
    hud.render(makeFrame({ stage: 'apartment', elapsed: 6.5, remaining: null }), locales.en);
    expect(mission?.hidden).toBe(true);

    // Retrying resets transient notices so they appear once again.
    hud.reset();
    hud.render(makeFrame({ stage: 'street', elapsed: 0 }), locales.en);
    expect(controls?.hidden).toBe(false);
    expect(stageLabel?.hidden).toBe(false);
  });

  // Trazabilidad del caso. REQ-03.3.2 · CA-03.3.2.1 · TSK-03.3.2.1 · TST-03.3.2.1
  it('animates the three TV store sprites and triggers the news dialogue once near the TV', () => {
    const spritesDir = resolve(process.cwd(), 'public/assets/sprites');
    for (const key of TV_STORE_FRAMES) {
      const filePath = resolve(spritesDir, `${key}.png`);
      expect(existsSync(filePath), `Missing ${filePath}`).toBe(true);
      expect(pngSize(filePath)).toEqual([1574, 624]);
    }

    const tvObject = streetMap.layers[0].objects.find((obj) => obj.type === 'tv');
    expect(tvObject?.x).toBe(10346);

    expect(tvFrameKey(0)).toBe('tv-store-1');
    expect(tvFrameKey(0.21)).toBe('tv-store-2');
    expect(tvFrameKey(0.41)).toBe('tv-store-3');
    expect(tvFrameKey(0.61)).toBe('tv-store-1');
    expect(tvFrameKey(-1)).toBe('tv-store-1');

    const createdImage = {
      texture: { key: 'tv-store-1' },
      setOrigin: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
      setTexture: vi.fn(function (this: { texture: { key: string } }, next: string) {
        this.texture.key = next;
        return this;
      }),
      setPosition: vi.fn().mockReturnThis(),
      setAlpha: vi.fn().mockReturnThis(),
      setVisible: vi.fn().mockReturnThis(),
      visible: true,
    };
    const mockGraphics = {
      setDepth: vi.fn().mockReturnThis(),
      clear: vi.fn().mockReturnThis(),
      fillStyle: vi.fn().mockReturnThis(),
      fillRect: vi.fn().mockReturnThis(),
      fillRoundedRect: vi.fn().mockReturnThis(),
      fillTriangle: vi.fn().mockReturnThis(),
      fillEllipse: vi.fn().mockReturnThis(),
      fillCircle: vi.fn().mockReturnThis(),
      lineStyle: vi.fn().mockReturnThis(),
      strokeRect: vi.fn().mockReturnThis(),
    };
    const mockScene = {
      add: {
        graphics: vi.fn(() => mockGraphics),
        image: vi.fn(() => createdImage),
      },
    } as unknown as Phaser.Scene;

    const interactables = new InteractableItems(mockScene);
    const frameWithTv = makeFrame({
      markers: [
        {
          id: 2,
          x: 10346,
          kind: 'tv',
          lane: 1,
          floor: 0,
          label: 0,
          available: false,
          state: 'closed',
        },
      ],
    });
    interactables.draw(frameWithTv, 9800, 0.25, 0.3);
    expect(createdImage.setTexture).toHaveBeenCalledWith('tv-store-2');
    expect(createdImage.setPosition).toHaveBeenCalledWith(546, TV_STORE_Y);
    expect(createdImage.setAlpha).toHaveBeenCalledWith(0.7);
    expect(createdImage.setVisible).toHaveBeenCalledWith(true);

    // Entering, leaving and returning near TV triggers 'news' dialogue only once; apartment skips 'refuge'.
    const bus = new TypedEventBus<GameEvents>();
    const cues: GameEvents['cue'][] = [];
    bus.on('cue', (cue) => {
      cues.push(cue);
    });
    const tvWorld: World = {
      street: {
        length: 4000,
        floors: 1,
        markers: [{ id: 2, x: 1800, kind: 'tv', lane: 1, floor: 0, label: 0, available: false }],
      },
      building: { length: 2400, floors: 1, markers: [] },
      apartment: { length: 1920, floors: 1, markers: [] },
      survivor: { length: 3000, floors: 1, markers: [] },
    };
    const state = new GameState(bus, tvWorld, 'story', undefined, () => 0.99);
    // Start at x=210 (far from tv at x=1800): news has not triggered yet.
    bus.emit('command', { type: 'step', seconds: 0.2, direction: 1, sprint: false });
    expect(cues).not.toContain('news');
    // Walk near TV (x >= 1120).
    for (let i = 0; i < 40; i++)
      bus.emit('command', { type: 'step', seconds: 0.1, direction: 1, sprint: true });
    expect(cues.filter((cue) => cue === 'news')).toHaveLength(1);
    // Walk away and come back near TV: still only once.
    for (let i = 0; i < 30; i++)
      bus.emit('command', { type: 'step', seconds: 0.1, direction: -1, sprint: true });
    for (let i = 0; i < 30; i++)
      bus.emit('command', { type: 'step', seconds: 0.1, direction: 1, sprint: true });
    expect(cues.filter((cue) => cue === 'news')).toHaveLength(1);
    state.dispose();

    const aptCues: GameEvents['cue'][] = [];
    const aptBus = new TypedEventBus<GameEvents>();
    aptBus.on('cue', (cue) => {
      aptCues.push(cue);
    });
    const aptState = new GameState(aptBus, tvWorld, 'story', {
      level: 3,
      life: 100,
      points: 0,
      victims: 0,
      reality: { value: 0, reality: 'normal', fractures: 0, cooldown: 0, remaining: 0 },
      inventory: { weapon: null, durability: 0, calmers: 0 },
    });
    expect(aptCues).not.toContain('refuge');
    aptState.dispose();
  });

  // Trazabilidad del caso. REQ-05.4.1 · CA-05.4.1.1 · TSK-05.4.1.1 · TST-05.4.1.1
  it('frames the Level 3 psychosis room without distortion, keeps cuy visible and places dialogue below windows', () => {
    const filePath = resolve(process.cwd(), 'public/assets/sprites/apartment-psychosis.png');
    expect(existsSync(filePath)).toBe(true);
    expect(pngSize(filePath)).toEqual([
      APARTMENT_PSYCHOSIS_LAYOUT.sourceWidth,
      APARTMENT_PSYCHOSIS_LAYOUT.sourceHeight,
    ]);

    expect(APARTMENT_NORMAL_LAYOUT.scaleY).toBeLessThan(1);
    expect(APARTMENT_NORMAL_LAYOUT.playerScale).toBeGreaterThan(1);
    expect(APARTMENT_NORMAL_LAYOUT.rugCenterY).toBeGreaterThanOrEqual(850);
    expect(APARTMENT_NORMAL_LAYOUT.rugCenterY).toBeLessThanOrEqual(890);
    expect(APARTMENT_PSYCHOSIS_LAYOUT.scale).toBeGreaterThan(0);
    expect(APARTMENT_PSYCHOSIS_LAYOUT.cuyBounds.left).toBeGreaterThanOrEqual(0);
    expect(APARTMENT_PSYCHOSIS_LAYOUT.cuyBounds.right).toBeLessThanOrEqual(1920);
    expect(APARTMENT_PSYCHOSIS_LAYOUT.cuyBounds.top).toBeGreaterThanOrEqual(0);
    expect(APARTMENT_PSYCHOSIS_LAYOUT.cuyBounds.bottom).toBeLessThanOrEqual(1080);

    // Dialogue bubble (anchored at bottom y, ~140px tall) sits cleanly below the windows (windowBottomY) and clear of cuy.
    expect(SHOOTER_DIALOGUE_POS.y - 140).toBeGreaterThan(APARTMENT_PSYCHOSIS_LAYOUT.windowBottomY);
    expect(SHOOTER_DIALOGUE_POS.x + 260).toBeLessThan(APARTMENT_PSYCHOSIS_LAYOUT.cuyBounds.left);
  });
});
