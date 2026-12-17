import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import type { GameFrame } from '../../src/domain/state/GameState';
import type { World } from '../../src/domain/state/World';
import { GameApp } from '../../src/phaser/GameApp';
import { UIScene, clock } from '../../src/phaser/scenes/UIScene';
import {
  flattenLocaleKeys,
  getLocale,
  isLanguage,
  locales,
  supportedLanguages,
} from '../../src/phaser/systems/i18n';

vi.mock('../../src/phaser/systems/CinematicAssets', () => ({
  cinematicSource: () => undefined,
}));

const sampleWorld: World = {
  street: { length: 3000, floors: 1, markers: [] },
  building: { length: 2400, floors: 3, markers: [] },
  apartment: { length: 1920, floors: 1, markers: [] },
  survivor: { length: 3000, floors: 1, markers: [] },
};

function makeFrame(overrides: Partial<GameFrame> = {}): GameFrame {
  return {
    stage: 'street',
    mode: 'story',
    life: 82,
    victims: 2,
    points: 1450,
    player: { x: 400, lane: 1, stamina: 64, running: false },
    reality: { value: 45, reality: 'normal', fractures: 1, cooldown: 0, remaining: 0 },
    inventory: { weapon: 'bottle', durability: 3, calmers: 2 },
    floor: 0,
    floors: 1,
    hidden: false,
    remaining: 185,
    elapsed: 42,
    wave: 1,
    markers: [],
    nearby: 'calmer',
    actors: [],
    pursuer: null,
    shooter: { wave: 2, hits: 7, life: 84, targets: [], result: 'playing' },
    length: 3000,
    outcome: null,
    elevatorOpen: false,
    elevatorRemaining: 0,
    ...overrides,
  };
}

function createMockGame() {
  const stop = vi.fn();
  const start = vi.fn();
  return {
    scene: { stop, start },
  } as unknown as Phaser.Game;
}

describe('HUD, bilingual overflow safeguards and live localization', () => {
  // Trazabilidad de la suite. REQ-03.2.1 · CA-03.2.1.1 · TSK-03.2.1.1 · TST-03.2.1.1
  // Trazabilidad de la suite. REQ-03.2.1 · CA-03.2.1.2 · TSK-03.2.1.2 · TST-03.2.1.2
  // Trazabilidad de la suite. REQ-03.2.2 · CA-03.2.2.1 · TSK-03.2.2.1 · TST-03.2.2.1
  // Trazabilidad de la suite. REQ-03.2.2 · CA-03.2.2.2 · TSK-03.2.2.2 · TST-03.2.2.2
  let view: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    document.documentElement.lang = 'es';
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: false }),
    });
    view = document.createElement('div');
    document.body.append(view);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // EP-03 / FT-03.2 / REQ-03.2.1 / CA-03.2.1.1 / TSK-03.2.1.1 / TST-03.2.1.1
  it('shows all world controls and switches to shooter and dialogue controls in the active language', () => {
    const hud = new UIScene();
    hud.render(makeFrame(), locales.es);
    const guide = hud.root.querySelector('.hud-controls');
    expect(Array.from(guide?.querySelectorAll('kbd') ?? [], (key) => key.textContent)).toEqual([
      'A / D · ← / →',
      'W / S · ↑ / ↓',
      'Shift',
      'E',
      'Q',
      'Clic izquierdo',
      'Esc',
    ]);
    hud.render(makeFrame(), locales.en);
    expect(guide?.textContent).toContain('Left click');
    hud.render(makeFrame({ stage: 'shooter' }), locales.en);
    expect(guide?.textContent).toContain('MouseAimLeft clickShoot');
    expect(guide?.textContent).not.toContain('Change lanes');
    hud.render(makeFrame({ stage: 'reveal' }), locales.es);
    expect(guide?.textContent).toContain('Avanzar diálogo');
    expect(guide?.querySelectorAll('li')).toHaveLength(2);
  });

  it('updates nearby advice without a clock tick and gives urgent advice priority over loot', () => {
    const hud = new UIScene();
    const target = {
      id: 1,
      kind: 'civilian' as const,
      x: 480,
      lane: 1 as const,
      hp: 50,
      velocity: -45,
      struck: false,
      touched: false,
      scored: false,
    };
    const frame = makeFrame({ nearby: null });
    const { hints } = locales.es.controls;
    const message = () => hud.root.querySelector('[role="status"]')?.textContent;
    const prompt = () => hud.root.querySelector('.prompt')?.textContent;
    const render = (change: Partial<GameFrame> = {}) => {
      hud.render({ ...frame, ...change }, locales.es);
    };

    render({ actors: [target] });
    expect(message()).toBe(hints.pedestrian);
    render({ actors: [target], nearby: 'calmer' });
    expect(message()).toBe('');
    expect(prompt()).toContain('[E]');
    render({ actors: [{ ...target, x: 750 }] });
    expect(message()).toBe('');

    const reality = { ...frame.reality, reality: 'fracture' as const };
    const threat = { ...target, kind: 'imagined' as const };
    render({ actors: [target], reality });
    expect(message()).toBe(hints.civilian);
    render({ actors: [threat], reality, nearby: 'calmer' });
    expect(message()).toBe(hints.attack);
    expect(prompt()).toBe('');
    render({ actors: [{ ...threat, x: 650 }], reality });
    expect(message()).toBe(hints.evade);
    render({ actors: [threat], reality, inventory: { ...frame.inventory, weapon: null } });
    expect(message()).toBe(hints.evade);
    render({ actors: [{ ...threat, hp: 0 }], reality });
    expect(message()).toBe('');
    render({ stage: 'building', pursuer: { x: 200, lane: 0, tracking: true } });
    expect(message()).toBe(hints.pursuedBuilding);
    render({ stage: 'building', nearby: 'stairs', pursuer: { x: 200, lane: 0, tracking: true } });
    expect(prompt()).toContain(locales.es.marker.stairs);
    render({ hidden: true });
    expect(message()).toBe(hints.leaveHideout);
    render({ actors: [threat], reality, notice: 'calmers-full' });
    expect(message()).toContain('(3/3)');
  });

  // Trazabilidad del caso. REQ-03.2.1 · CA-03.2.1.1 · TSK-03.2.1.1 · TST-03.2.1.1
  it('renders HUD metrics accurately across phases, shooter mode and boundary extremes', () => {
    const hud = new UIScene();
    expect(hud.root.hidden).toBe(true);
    expect(clock(-5)).toBe('00:00');
    expect(clock(125)).toBe('02:05');

    hud.render(makeFrame(), locales.es);
    expect(hud.root.hidden).toBe(false);
    expect(hud.root.classList.contains('fractured')).toBe(false);
    expect(hud.root.textContent).toContain('Vida82');
    expect(hud.root.textContent).toContain('Estamina64');
    expect(hud.root.textContent).toContain('Inestabilidad45');
    expect(hud.root.textContent).toContain('Botella ×3');
    expect(hud.root.textContent).toContain('03:05');
    expect(hud.root.textContent).toContain('La calle');
    expect(hud.root.textContent).toContain('[E] Calmante ficticio');

    hud.render(
      makeFrame({
        stage: 'building',
        floor: 1,
        floors: 3,
        hidden: true,
        life: 140,
        player: { x: 400, lane: 1, stamina: -10, running: false },
        reality: {
          value: Number.NaN,
          reality: 'fracture',
          fractures: 2,
          cooldown: 0,
          remaining: 9,
        },
        inventory: { weapon: null, durability: 0, calmers: 0 },
      }),
      locales.es,
    );
    const bars = Array.from(hud.root.querySelectorAll<HTMLProgressElement>('progress'));
    expect(bars.map((bar) => bar.value)).toEqual([100, 0, 0]);
    expect(bars.map((bar) => bar.getAttribute('aria-valuenow'))).toEqual(['100', '0', '0']);
    expect(hud.root.classList.contains('fractured')).toBe(true);
    expect(hud.root.textContent).toContain('Sin arma');
    expect(hud.root.textContent).toContain('2/3');
    expect(hud.root.textContent).toContain(locales.es.hud.hidden);

    hud.render(
      makeFrame({
        stage: 'shooter',
        remaining: null,
        elapsed: 90,
        shooter: { wave: 3, hits: 14, life: 0, targets: [], result: 'lost' },
      }),
      locales.en,
    );
    expect(hud.root.classList.contains('fractured')).toBe(true);
    expect(hud.root.querySelectorAll('progress')).toHaveLength(1);
    expect(hud.root.textContent).toContain('Health0');
    expect(hud.root.textContent).toContain('Wave3');
    expect(hud.root.textContent).toContain('Hits14');
    expect(hud.root.textContent).toContain('The Fracture');

    hud.render(
      makeFrame({
        stage: 'survivor',
        mode: 'survivor',
        wave: 4,
        remaining: null,
        elapsed: 112,
        nearby: null,
      }),
      locales.en,
    );
    expect(hud.root.textContent).toContain('01:52');
    expect(hud.root.textContent).toContain('1450');
    expect(hud.root.textContent).toContain('Wave4');
  });

  // Trazabilidad del caso. REQ-03.2.1 · CA-03.2.1.2 · TSK-03.2.1.2 · TST-03.2.1.2
  it('enforces bilingual text wrapping and overflow guards for 960x540 and 1280x720 layouts', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/style.css'), 'utf8');
    expect(css).toMatch(/\.panel\s*\{[^}]*overflow-x:\s*hidden/s);
    expect(css).toMatch(/\.mission\s*\{[^}]*max-width:/s);
    expect(css).toMatch(/\.prompt\s*\{[^}]*bottom:\s*14%/s);
    expect(css).toMatch(/\.stage-label\s*\{[^}]*max-width:/s);
    expect(css).toMatch(/th,\s*td\s*\{[^}]*overflow-wrap:\s*anywhere/s);

    const hud = new UIScene();
    for (const language of supportedLanguages) {
      const locale = getLocale(language);
      hud.render(
        makeFrame({
          stage: 'building',
          floor: 2,
          floors: 3,
          points: 999999,
          victims: 99,
          nearby: 'calmer',
          inventory: { weapon: 'bottle', durability: 3, calmers: 3 },
        }),
        locale,
      );
      expect(hud.root.querySelector('.mission')?.textContent).toBe(locale.objective.building);
      expect(hud.root.querySelector('.prompt')?.textContent).toBe('[E] ' + locale.marker.calmer);
    }
  });

  // Trazabilidad del caso. REQ-03.2.2 · CA-03.2.2.1 · TSK-03.2.2.1 · TST-03.2.2.1
  it('validates language guards and deep ES/EN key parity', () => {
    expect(isLanguage('es')).toBe(true);
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('fr')).toBe(false);
    expect(flattenLocaleKeys(locales.es)).toEqual(flattenLocaleKeys(locales.en));
    expect(flattenLocaleKeys(locales.es).length).toBeGreaterThan(100);
  });

  // Trazabilidad del caso. REQ-03.2.2 · CA-03.2.2.2 · TSK-03.2.2.2 · TST-03.2.2.2
  it('switches ES/EN live during active Story and Survivor runs without restarting or leaving stale text', () => {
    for (const mode of ['story', 'survivor'] as const) {
      localStorage.clear();
      view.replaceChildren();
      const app = new GameApp(view);
      vi.spyOn(app.audio, 'unlock').mockImplementation(() => undefined);
      app.world = sampleWorld;
      app.bind(createMockGame());
      app.showMenu();

      const startButton = Array.from(view.querySelectorAll<HTMLButtonElement>('button')).find(
        (button) =>
          button.textContent.includes(mode === 'story' ? locales.es.menu.story : 'Survivor'),
      );
      startButton?.click();
      expect(app.state).toBeDefined();

      app.command({ type: 'step', seconds: 2, direction: 1, sprint: false });
      const before = app.state?.snapshot();
      expect(before).toBeDefined();
      if (before) app.frame(before, mode === 'story' ? 'Level1Scene' : 'SurvivorScene');

      if (mode === 'story') {
        app.events.emit('cue', 'news');
        expect(app.tickDialogue(0.1)).toBe(locales.es.dialogue.news[0]);
      } else {
        app.events.emit('cue', 'fracture');
        expect(app.tickDialogue(0.1)).toBe(locales.es.dialogue.fracture[0]);
      }

      const hud = view.querySelector<HTMLElement>('.hud');
      expect(hud?.textContent).toContain(locales.es.hud.life);
      expect(hud?.textContent).not.toContain(locales.en.hud.life);

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(app.paused).toBe(true);
      const settingsButton = Array.from(view.querySelectorAll<HTMLButtonElement>('button')).find(
        (button) => button.textContent === locales.es.menu.settings,
      );
      settingsButton?.click();

      const select = view.querySelector<HTMLSelectElement>('select');
      expect(select?.value).toBe('es');
      if (select) {
        select.value = 'en';
        select.dispatchEvent(new Event('change'));
      }

      expect(document.documentElement.lang).toBe('en');
      expect(view.querySelector('.panel-title')?.textContent).toBe(locales.en.menu.settings);
      expect(hud?.textContent).toContain(locales.en.hud.life);
      expect(hud?.textContent).not.toContain(locales.es.hud.life);
      expect(hud?.textContent).not.toContain(locales.es.hud.stamina);

      const after = app.state?.snapshot();
      expect(after?.stage).toBe(before?.stage);
      expect(after?.elapsed).toBe(before?.elapsed);
      expect(after?.points).toBe(before?.points);
      expect(after?.wave).toBe(before?.wave);

      const backButton = Array.from(view.querySelectorAll<HTMLButtonElement>('button')).find(
        (button) => button.textContent === locales.en.menu.back,
      );
      backButton?.click();
      expect(view.querySelector('.panel-title')?.textContent).toBe(locales.en.menu.pause);

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(app.paused).toBe(false);

      const subtitleAfter = app.tickDialogue(0.1);
      if (mode === 'story') expect(subtitleAfter).toBe(locales.en.dialogue.news[0]);
      else expect(subtitleAfter).toBe(locales.en.dialogue.fracture[0]);

      app.showMenu();
    }
  });
});
