import { describe, expect, it } from 'vitest';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';
import { GameState } from '../../src/domain/state/GameState';
import type { CampaignSave, Command, GameEvents } from '../../src/domain/state/GameState';
import type { Direction, Lane } from '../../src/domain/state/LaneMovementLogic';
import type { Marker, MarkerKind, World } from '../../src/domain/state/World';

function marker(
  id: number,
  kind: MarkerKind,
  x: number,
  lane: Lane = 1,
  floor = 0,
  available = true,
): Marker {
  return { id, kind, x, lane, floor, available, label: id };
}

const world: World = {
  street: {
    length: 2700,
    floors: 1,
    markers: [
      marker(1, 'lamp', 210),
      marker(2, 'tv', 617),
      marker(3, 'bottle', 1000),
      marker(4, 'tutorial', 1450),
      marker(5, 'exit', 1740),
      marker(6, 'calmer', 1010, 0),
      marker(7, 'stone', 1400, 0),
      marker(8, 'branch', 2200, 0),
    ],
  },
  building: {
    length: 3100,
    floors: 2,
    markers: [
      marker(1, 'door', 350),
      marker(2, 'axe', 300, 2),
      marker(3, 'stairs', 1020),
      marker(4, 'elevator', 1800),
      marker(5, 'exit', 700, 1, 1),
      marker(6, 'elevator', 1600, 1, 1),
      marker(7, 'stairs', 2400, 1, 1),
      marker(8, 'door', 390, 1, 1, false),
    ],
  },
  apartment: { length: 2200, floors: 1, markers: [marker(1, 'drawer', 600)] },
  survivor: { length: 1920, floors: 1, markers: [] },
};

function start(
  mode: 'story' | 'survivor' = 'story',
  save?: CampaignSave,
  random = () => 0.99,
  map = world,
) {
  const events = new TypedEventBus<GameEvents>();
  const results: GameEvents['result'][] = [];
  const cues: GameEvents['cue'][] = [];
  const saves: CampaignSave[] = [];
  events.on('result', (result) => {
    results.push(result);
  });
  events.on('cue', (cue) => {
    cues.push(cue);
  });
  events.on('checkpoint', (value) => {
    saves.push(value);
  });
  const game = new GameState(events, map, mode, save, random);
  function send(command: Command) {
    events.emit('command', command);
  }
  function step(seconds: number, direction: Direction = 0, sprint = false) {
    const parts = Math.max(1, Math.ceil(seconds * 30));
    for (let i = 0; i < parts; i++)
      send({ type: 'step', seconds: seconds / parts, direction, sprint });
  }
  const frame = () => game.snapshot();
  const go = (x: number) => {
    const distance = x - frame().player.x;
    step(Math.abs(distance) / 235, distance > 0 ? 1 : -1);
  };
  const interact = () => {
    send({ type: 'interact' });
  };
  const lane = (direction: -1 | 1) => {
    send({ type: 'lane', direction });
  };
  const hit = (x: number, y = 0) => {
    send({ type: 'attack', x, y });
  };
  return { game, send, step, frame, go, interact, lane, hit, results, cues, saves };
}

const checkpoint: CampaignSave = {
  level: 2,
  life: 78,
  points: 100,
  victims: 2,
  inventory: { weapon: 'bottle', durability: 2, calmers: 1 },
  reality: { value: 20, fractures: 1, reality: 'normal', cooldown: 0, remaining: 0 },
};

describe('campaign through the event bus', () => {
  // Trazabilidad de la suite. REQ-01.2.1 · CA-01.2.1.1 · TSK-01.2.1.1 · TST-01.2.1.1
  // Trazabilidad de la suite. REQ-01.2.1 · CA-01.2.1.2 · TSK-01.2.1.2 · TST-01.2.1.2
  // Trazabilidad de la suite. REQ-04.2.1 · CA-04.2.1.1 · TSK-04.2.1.1 · TST-04.2.1.1
  // Trazabilidad de la suite. REQ-04.1.2 · CA-04.1.2.1 · TSK-04.1.2.1 · TST-04.1.2.1
  // Trazabilidad de la suite. REQ-01.2.2 · CA-01.2.2.1 · TSK-01.2.2.1 · TST-01.2.2.1
  // Trazabilidad del caso. REQ-01.2.1 · CA-01.2.1.1 · TSK-01.2.1.1 · TST-01.2.1.1
  it('runs all three levels, including a victim, timeout clocks, hideout, shooter and reveal', () => {
    const run = start();
    expect(run.cues).toEqual(['wake']);
    run.interact();
    run.step(-1);
    run.go(1000);
    run.interact();
    run.hit(1450);
    expect(run.frame().inventory.durability).toBe(3);
    run.lane(-1);
    run.interact();
    run.lane(1);
    run.go(1740);
    expect(run.frame().tutorial).toBe('survive');
    run.interact();
    expect(run.frame().stage).toBe('street');
    run.go(1409);
    run.hit(1450);
    run.hit(1450);
    expect(run.frame().victims).toBe(1);
    run.step(0.35);
    run.hit(1450);
    expect(run.frame().actors.find((actor) => actor.kind === 'civilian')?.hp).toBe(0);
    run.send({ type: 'calm' });
    expect(run.frame().reality.value).toBe(70);
    run.lane(-1);
    run.go(1735);
    run.step(13.5);
    expect(run.frame().remaining).toBeGreaterThan(285);
    expect(run.cues).toEqual(
      expect.arrayContaining(['news', 'lanes', 'fracture', 'recover', 'pursuit']),
    );
    run.lane(1);
    run.interact();
    expect(run.frame()).toMatchObject({ stage: 'building', victims: 1, remaining: 240 });
    run.go(350);
    run.interact();
    expect(run.frame().hidden).toBe(true);
    run.lane(-1);
    run.hit(500);
    run.step(0.2, 1);
    expect(run.frame()).toMatchObject({ player: { lane: 1 }, hidden: true });
    expect(run.frame().remaining).toBeLessThan(240);
    run.interact();
    run.lane(1);
    run.go(300);
    run.interact();
    expect(run.frame().inventory.weapon).toBe('axe');
    run.lane(1);
    run.lane(-1);
    run.go(1020);
    run.interact();
    expect(run.frame().floor).toBe(1);
    run.go(700);
    run.interact();
    expect(run.frame().stage).toBe('apartment');
    expect(run.saves.map((save) => [save.level, save.victims])).toEqual([
      [2, 1],
      [3, 1],
    ]);
    run.go(600);
    run.interact();
    expect(run.frame()).toMatchObject({ stage: 'shooter', nearby: null });
    const campaign = run.frame();
    run.lane(1);
    run.send({ type: 'calm' });
    run.interact();
    run.hit(4, 4);
    for (let i = 0; i < 120 && run.frame().stage === 'shooter'; i++) {
      run.step(0.2);
      for (const target of run.frame().shooter.targets) run.hit(target.x, target.y);
    }
    expect(run.frame()).toMatchObject({
      stage: 'reveal',
      life: campaign.life,
      points: campaign.points,
      reality: campaign.reality,
      inventory: campaign.inventory,
      victims: 1,
      shooter: { hits: 18 },
    });
    run.interact();
    expect(run.frame().stage).toBe('reveal');
    run.step(1.1);
    run.interact();
    expect(run.frame().stage).toBe('complete');
    expect(run.results.map(({ level, outcome }) => [level, outcome])).toEqual([
      [1, 'complete'],
      [2, 'complete'],
      [3, 'complete'],
    ]);
    run.game.dispose();
    run.go(900);
    expect(run.frame().stage).toBe('complete');
  });

  // Trazabilidad del caso. REQ-01.2.1 · CA-01.2.1.2 · TSK-01.2.1.2 · TST-01.2.1.2
  it('restores a checkpoint and records apartment defeat from the isolated shooter', () => {
    const run = start('story', { ...checkpoint, level: 3 });
    expect(run.frame()).toMatchObject({ life: 78, victims: 2, points: 100, stage: 'apartment' });
    run.go(600);
    run.interact();
    run.step(30);
    expect(run.frame()).toMatchObject({
      stage: 'defeat',
      outcome: 'shooter',
      life: 78,
      victims: 2,
    });
    expect(run.results[0]).toMatchObject({ mode: 'story', level: 3, outcome: 'shooter' });
  });

  // REQ-02.2.2 · CA-02.2.2.1 · TSK-02.2.2.1 · TST-02.2.2.1
  it('allows the first shooter shot after a melee attack in the apartment', () => {
    const run = start('story', {
      ...checkpoint,
      level: 3,
      reality: { ...checkpoint.reality, reality: 'fracture', remaining: 13 },
    });
    run.go(600);
    run.hit(610);
    run.interact();
    expect(run.frame().stage).toBe('shooter');
    run.step(0.6);
    const [target] = run.frame().shooter.targets;
    expect(target).toBeDefined();
    run.hit(target.x, target.y);
    expect(run.frame().shooter.hits).toBe(1);
    expect(run.frame()).toMatchObject({ life: 78, points: 100, victims: 2 });
  });

  // Trazabilidad del caso. REQ-04.2.1 · CA-04.2.1.1 · TSK-04.2.1.1 · TST-04.2.1.1
  it('counts a police capture and an elapsed pursuit timer independently', () => {
    const captured = start('story', checkpoint);
    captured.step(6);
    expect(captured.frame().outcome).toBe('captured');
    const timeout = start('story', checkpoint);
    timeout.lane(-1);
    timeout.go(2950);
    timeout.step(240);
    expect(timeout.frame().outcome).toBe('timeout');
  });

  // Trazabilidad del caso. REQ-04.1.2 · CA-04.1.2.1 · TSK-04.1.2.1 · TST-04.1.2.1
  it('generates elevator groups and maintains a valid escape corridor', () => {
    const run = start('story', checkpoint, () => 0);
    run.lane(-1);
    run.go(1455);
    run.step(4);
    expect(run.cues).toContain('shadow');
    expect(run.frame().actors.length).toBeGreaterThan(0);
    expect(run.frame().actors.every((actor) => actor.lane !== 0)).toBe(true);
    run.step(0.4);
    expect(run.frame().elevatorOpen).toBe(true);
  });

  // Trazabilidad del caso. REQ-01.2.2 · CA-01.2.2.1 · TSK-01.2.2.1 · TST-01.2.2.1
  it('supports an open survival run, restocks equipment and ends on damage', () => {
    const run = start('survivor', undefined, () => 0);
    run.lane(-1);
    run.go(950);
    run.interact();
    expect(run.frame().inventory.calmers).toBe(1);
    run.send({ type: 'calm' });
    expect(run.frame().inventory.calmers).toBe(0);
    run.step(36, 1, true);
    expect(run.frame()).toMatchObject({ wave: 2, life: 100 });
    expect(run.frame().points).toBeGreaterThan(1500);
    run.lane(1);
    run.step(240, 1);
    expect(run.frame().outcome).toBe('life');
    expect(run.results[0]).toMatchObject({ mode: 'survivor', outcome: 'life' });
  });
});
