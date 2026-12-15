import { describe, expect, it } from 'vitest';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';
import { GameState } from '../../src/domain/state/GameState';
import type { GameEvents, Command } from '../../src/domain/state/GameState';
import type { World, Marker } from '../../src/domain/state/World';
import { UIScene } from '../../src/phaser/scenes/UIScene';
import { locales } from '../../src/phaser/systems/i18n';

function start(tutorial = true) {
  const markers: Marker[] = Array.from({ length: 4 }, (_, id) => ({
    id,
    kind: 'calmer',
    x: 210,
    lane: 1,
    floor: 0,
    label: id,
    available: true,
  }));
  if (tutorial)
    markers.push({ id: 9, kind: 'tutorial', x: 700, lane: 1, floor: 0, label: 0, available: true });
  const empty = { length: 5000, floors: 1, markers: [] };
  const world: World = {
    street: { ...empty, markers },
    building: empty,
    apartment: empty,
    survivor: empty,
  };
  const bus = new TypedEventBus<GameEvents>();
  const sounds: GameEvents['sound'][] = [];
  bus.on('sound', (sound) => {
    sounds.push(sound);
  });
  const game = new GameState(bus, world, 'story', undefined, () => 0);
  const send = (command: Command) => {
    bus.emit('command', command);
  };
  const step = (direction: -1 | 0 | 1, seconds = 1 / 60) => {
    send({ type: 'step', seconds, direction, sprint: true });
  };
  return { game, sounds, send, step };
}

describe('player feedback regressions', () => {
  // EP-02 / FT-02.2 / REQ-02.2.1 / CA-02.2.1.2 / TSK-02.2.1.2 / TST-02.2.1.2
  it('keeps the fourth medicine until one is consumed, reports the cap, then allows pickup', () => {
    const { game, send, step, sounds } = start();
    for (let i = 0; i < 4; i++) send({ type: 'interact' });
    expect(game.snapshot().inventory.calmers).toBe(3);
    expect(game.snapshot().notice).toBe('calmers-full');
    expect(game.snapshot().markers.filter((m) => m.kind === 'calmer')).toHaveLength(1);
    expect(sounds.filter((s) => s === 'pickup')).toHaveLength(3);
    step(0, 3.1);
    expect(game.snapshot().notice).toBeUndefined();
    send({ type: 'interact' });
    expect(game.snapshot().notice).toBe('calmers-full');
    send({ type: 'calm' });
    expect(game.snapshot().notice).toBeUndefined();
    send({ type: 'interact' });
    expect(game.snapshot().inventory.calmers).toBe(3);
    expect(game.snapshot().markers.filter((m) => m.kind === 'calmer')).toHaveLength(0);
    game.dispose();
  });

  // EP-02 / FT-02.1 / REQ-02.1.1 / CA-02.1.1.1 / TSK-02.1.1.1 / TST-02.1.1.1
  it.each([-1, 1] as const)(
    'blocks bypass in an adjacent lane (%i) and releases after the encounter',
    (direction) => {
      const { game, send, step, sounds } = start();
      send({ type: 'lane', direction });
      for (let i = 0; i < 900; i++) step(1);
      expect(game.snapshot().player.x).toBe(860);
      expect(game.snapshot().tutorial).toBe('collision');
      expect(game.snapshot().tutorialBlocked).toBe(true);
      expect(game.snapshot().actors.some((a) => a.x === 700)).toBe(true);
      sounds.length = 0;
      for (let i = 0; i < 60; i++) step(1);
      expect(sounds).not.toContain('footstep');
      step(-1);
      expect(game.snapshot().player.x).toBeLessThan(860);
      expect(game.snapshot().tutorialBlocked).toBe(false);
      send({ type: 'lane', direction: direction === 1 ? -1 : 1 });
      for (let i = 0; i < 40; i++) step(-1);
      expect(game.snapshot().tutorial).toBe('survive');
      for (let i = 0; i < 120; i++) step(1);
      expect(game.snapshot().player.x).toBeGreaterThan(860);
      game.dispose();
    },
  );

  it('does not constrain a map without a tutorial marker', () => {
    const { game, step } = start(false);
    for (let i = 0; i < 600; i++) step(1);
    expect(game.snapshot().player.x).toBeGreaterThan(1000);
    expect(game.snapshot().tutorialBlocked).toBe(false);
    game.dispose();
  });

  // EP-05 / FT-05.2 / REQ-05.2.1 / CA-05.2.1.2 / TSK-05.2.1.2 / TST-05.2.1.2
  it('sounds moving nearby crowds at a bounded cadence, not a stationary tutorial actor', () => {
    const { game, sounds, step, send } = start();
    for (let i = 0; i < 60; i++) step(0);
    expect(sounds).not.toContain('npc-footstep');
    for (let i = 0; i < 90; i++) step(1);
    expect(game.snapshot().tutorial).toBe('survive');
    send({ type: 'lane', direction: -1 });
    sounds.length = 0;
    for (let i = 0; i < 600; i++) step(0);
    const count = sounds.filter((s) => s === 'npc-footstep').length;
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThanOrEqual(20);
    game.dispose();
  });

  it.each(['es', 'en'] as const)(
    'renders feedback in %s and clears it without stale HUD text',
    (lang) => {
      const { game, send } = start();
      const hud = new UIScene();
      for (let i = 0; i < 4; i++) send({ type: 'interact' });
      hud.render(game.snapshot(), locales[lang]);
      expect(hud.root.querySelector('[role="status"]')?.textContent).toContain('(3/3)');
      send({ type: 'calm' });
      hud.render(game.snapshot(), locales[lang]);
      expect(hud.root.querySelector('[role="status"]')?.textContent).toBe('');
      hud.render({ ...game.snapshot(), tutorialBlocked: true }, locales[lang]);
      expect(hud.root.querySelector('[role="status"]')?.textContent).toBe(
        locales[lang].hud.tutorialBoundary,
      );
      game.dispose();
    },
  );
});
