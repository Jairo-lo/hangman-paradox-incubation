import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import type { World } from '../../src/domain/state/World';
import { GameApp } from '../../src/phaser/GameApp';
import { AccessibilityController } from '../../src/phaser/systems/AccessibilityController';
import { PostFXPipeline } from '../../src/phaser/systems/PostFXPipeline';

const emptyWorld: World = {
  street: { length: 3000, floors: 1, markers: [] },
  building: { length: 2400, floors: 3, markers: [] },
  apartment: { length: 1920, floors: 1, markers: [] },
  survivor: { length: 3000, floors: 1, markers: [] },
};

function createMockScene() {
  const shake = vi.fn();
  const rectangle = {
    setDepth: vi.fn().mockReturnThis(),
    setFillStyle: vi.fn().mockReturnThis(),
  };
  const graphics = {
    setDepth: vi.fn().mockReturnThis(),
    clear: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(),
    fillRect: vi.fn().mockReturnThis(),
  };
  const scene = {
    add: {
      rectangle: vi.fn(() => rectangle),
      graphics: vi.fn(() => graphics),
    },
    cameras: {
      main: { shake },
    },
  } as unknown as Phaser.Scene;
  return { scene, shake };
}

function createMockGame(canvas: HTMLCanvasElement) {
  const stop = vi.fn();
  const start = vi.fn();
  const game = {
    canvas,
    scene: { stop, start },
  } as unknown as Phaser.Game;
  return { game, stop, start };
}

vi.mock('../../src/phaser/systems/CinematicAssets', () => ({
  cinematicSource: () => undefined,
}));

describe('accessibility preferences and keyboard navigation', () => {
  // Trazabilidad de la suite. REQ-03.1.2 · CA-03.1.2.1 · TSK-03.1.2.1 · TST-03.1.2.1
  // Trazabilidad de la suite. REQ-03.1.2 · CA-03.1.2.2 · TSK-03.1.2.2 · TST-03.1.2.2
  let view: HTMLElement;
  let canvas: HTMLCanvasElement;
  let app: GameApp | undefined;

  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    document.documentElement.lang = 'es';
    delete document.documentElement.dataset.reduceShake;
    delete document.documentElement.dataset.reduceFlashes;
    view = document.createElement('div');
    canvas = document.createElement('canvas');
    document.body.append(canvas, view);
  });

  afterEach(() => {
    app?.dispose();
    app = undefined;
    vi.restoreAllMocks();
  });

  it('waits until loading has completed before activating the menu flow', () => {
    app = new GameApp(view);
    const start = vi.spyOn(app, 'showMenu').mockImplementation(() => undefined);
    vi.spyOn(app.audio, 'unlock').mockImplementation(() => undefined);
    const screen = view.querySelector<HTMLElement>('.startup-screen');
    app.loadingProgressChanged(0.5);
    screen?.click();
    expect(start).not.toHaveBeenCalled();
    expect(view.querySelector('progress')?.value).toBe(0.5);
    app.readyToStart();
    expect(view.querySelector('progress')?.value).toBe(1);
    expect(view.querySelector('button')).toBeNull();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('lets Survivor nickname editing bypass global gameplay key capture', () => {
    app = new GameApp(view);
    vi.spyOn(app.audio, 'unlock').mockImplementation(() => undefined);
    app.world = emptyWorld;
    app.showMenu();
    view.querySelector<HTMLButtonElement>('[data-action="survivor"]')?.click();
    const frame = app.state?.snapshot();
    if (!frame) throw new Error('Survivor did not start');
    app.events.emit('result', {
      mode: 'survivor',
      level: 1,
      outcome: 'life',
      seconds: 12,
      score: 30,
      victims: 0,
      wave: 1,
    });
    app.frame({ ...frame, stage: 'defeat', outcome: 'life' }, 'SurvivorScene');
    const field = view.querySelector<HTMLInputElement>('input[name="nickname"]');
    if (!field) throw new Error('Score form did not appear');
    const capture = vi.fn((event: Event) => {
      event.preventDefault();
    });
    window.addEventListener('keydown', capture);
    try {
      for (const key of ['a', 'A', 'd', 'D', 'ArrowLeft', 'Backspace']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        expect(field.dispatchEvent(event)).toBe(true);
      }
      expect(capture).not.toHaveBeenCalled();
      view.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true }));
      expect(capture).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('keydown', capture);
    }
  });

  // Trazabilidad del caso. REQ-03.1.2 · CA-03.1.2.1 · TSK-03.1.2.1 · TST-03.1.2.1
  it('persists visual reduction preferences across reloads and applies them across fracture transitions', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });
    const reducedDefault = new AccessibilityController();
    expect(reducedDefault.current.shake).toBe(true);
    expect(reducedDefault.current.flashes).toBe(true);

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: false }),
    });
    const first = new AccessibilityController();
    const observed: boolean[] = [];
    const unsubscribe = first.subscribe((settings) => {
      observed.push(settings.flashes);
    });
    expect(first.current.shake).toBe(false);
    expect(first.current.flashes).toBe(false);
    first.update('shake', true);
    first.update('flashes', true);
    first.update('volume', 3);
    expect(first.current.volume).toBe(1);
    first.update('volume', Number.NaN);
    expect(first.current.volume).toBe(1);
    unsubscribe();
    expect(observed).toEqual([false, true, true, true]);

    const reloaded = new AccessibilityController();
    expect(reloaded.current.shake).toBe(true);
    expect(reloaded.current.flashes).toBe(true);
    expect(reloaded.current.volume).toBe(1);

    const { scene, shake } = createMockScene();
    const fx = new PostFXPipeline(scene);
    const softEnter = fx.render(true, 0.1, reloaded.current.shake, reloaded.current.flashes);
    const softExit = fx.render(false, 0.1, reloaded.current.shake, reloaded.current.flashes);
    expect(shake).not.toHaveBeenCalled();
    expect(softEnter).toBeCloseTo(0.3, 5);
    expect(softExit).toBeCloseTo(0.21, 5);

    reloaded.update('shake', false);
    reloaded.update('flashes', false);
    const fullEnter = fx.render(true, 0.1, reloaded.current.shake, reloaded.current.flashes);
    expect(shake).toHaveBeenCalledTimes(1);
    expect(fullEnter).toBeGreaterThan(softEnter);

    app = new GameApp(view);
    expect(document.documentElement.dataset.reduceShake).toBe('false');
    expect(document.documentElement.dataset.reduceFlashes).toBe('false');
    app.options.update('shake', true);
    app.options.update('flashes', true);
    expect(document.documentElement.dataset.reduceShake).toBe('true');
    expect(document.documentElement.dataset.reduceFlashes).toBe('true');
  });

  // Trazabilidad del caso. REQ-03.1.2 · CA-03.1.2.2 · TSK-03.1.2.2 · TST-03.1.2.2
  it('supports keyboard-only menu navigation, modal focus trap, Escape closing and game focus return', () => {
    app = new GameApp(view);
    vi.spyOn(app.audio, 'unlock').mockImplementation(() => undefined);
    app.world = emptyWorld;
    const { game } = createMockGame(canvas);
    app.bind(game);

    app.showMenu();
    const storyButton = view.querySelector<HTMLButtonElement>('[data-action="story"]');
    const languageButton = view.querySelector<HTMLButtonElement>('[data-action="language"]');
    expect(storyButton).not.toBeNull();
    expect(document.activeElement).toBe(storyButton);

    languageButton?.focus();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(storyButton);

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    );
    expect(document.activeElement).toBe(languageButton);

    view.querySelector<HTMLButtonElement>('[data-action="settings"]')?.click();
    const dialog = view.querySelector<HTMLElement>('[role="dialog"]');
    const select = view.querySelector<HTMLSelectElement>('select');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(select);

    if (select) {
      select.value = 'en';
      select.dispatchEvent(new Event('change'));
    }
    expect(document.activeElement).toBe(view.querySelector('select'));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.activeElement).toBe(view.querySelector('[data-action="settings"]'));

    view.querySelector<HTMLButtonElement>('[data-action="story"]')?.click();
    expect(app.paused).toBe(false);
    expect(view.querySelector<HTMLElement>('.overlay')?.hidden).toBe(true);
    expect(document.activeElement).toBe(canvas);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(app.paused).toBe(true);
    expect(document.activeElement).toBe(view.querySelector('[data-action="resume"]'));

    view.querySelector<HTMLButtonElement>('[data-action="settings"]')?.click();
    expect(document.activeElement).toBe(view.querySelector('select'));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(app.paused).toBe(true);
    expect(document.activeElement).toBe(view.querySelector('[data-action="settings"]'));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(app.paused).toBe(false);
    expect(view.querySelector<HTMLElement>('.overlay')?.hidden).toBe(true);
    expect(document.activeElement).toBe(canvas);
  });
});
