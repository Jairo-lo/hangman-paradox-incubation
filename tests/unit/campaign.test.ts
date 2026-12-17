import { describe, expect, it } from 'vitest';
import streetMap from '../../public/assets/tilemaps/street.json';
import balance from '../../src/domain/config/balance.json';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';
import { GameState } from '../../src/domain/state/GameState';
import type { CampaignSave, Command, GameEvents } from '../../src/domain/state/GameState';
import { lanes } from '../../src/domain/state/LaneMovementLogic';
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

const streetExitLane = streetMap.layers[0].objects
  .find((object) => object.type === 'exit')
  ?.properties.find((property) => property.name === 'lane')?.value as Lane;

const world: World = {
  street: {
    length: 2700,
    floors: 1,
    markers: [
      marker(1, 'lamp', 210),
      marker(2, 'tv', 617),
      marker(3, 'bottle', 1000),
      marker(4, 'tutorial', 1450),
      marker(5, 'exit', 1740, streetExitLane),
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

// Read each two-lane formation from emitted game state and model one deliberate keypress at a time.
function followCorridor(run: ReturnType<typeof start>, seconds: number) {
  const initial = run.frame();
  let lastId = Math.max(-1, ...initial.actors.map(({ id }) => id));
  let canSwitchAt = 0;
  let routeIndex = 0;
  const formations: { ids: Set<number>; lane: Lane }[] = [];

  for (let frameNumber = 0; frameNumber < seconds * 30; frameNumber += 1) {
    const frame = run.frame();
    const fresh = frame.actors.filter(({ id }) => id > lastId);
    if (fresh.length) {
      expect(fresh).toHaveLength(2);
      const lane = lanes.find((candidate) => !fresh.some((actor) => actor.lane === candidate));
      if (lane === undefined) throw new Error('A formation has no free lane');
      const previous = formations.at(-1);
      const olderActors = frame.actors.filter((actor) => previous?.ids.has(actor.id));
      if (previous && olderActors.length && previous.lane !== lane) {
        const separation =
          Math.min(...fresh.map(({ x }) => x)) - Math.max(...olderActors.map(({ x }) => x));
        const closingSpeed = balance.movement.walk + Math.abs(fresh[0].velocity);
        const timeBetweenContacts = (separation - 2 * balance.crowd.contactRadius) / closingSpeed;
        expect(timeBetweenContacts).toBeGreaterThanOrEqual(
          balance.crowd.reactionSeconds +
            Math.abs(previous.lane - lane) * balance.crowd.secondsPerLane,
        );
      }
      formations.push({ ids: new Set(fresh.map(({ id }) => id)), lane });
      lastId = Math.max(...fresh.map(({ id }) => id));
    }
    while (
      routeIndex < formations.length &&
      !frame.actors.some(
        (actor) =>
          formations[routeIndex].ids.has(actor.id) &&
          actor.x > frame.player.x - balance.crowd.contactRadius,
      )
    ) {
      routeIndex += 1;
    }
    const route = formations.at(routeIndex);
    if (route && route.lane !== frame.player.lane && frameNumber >= canSwitchAt) {
      run.lane(route.lane < frame.player.lane ? -1 : 1);
      canSwitchAt = frameNumber + Math.ceil(balance.crowd.secondsPerLane * 30);
    }
    run.step(1 / 30, 1);
    expect(run.frame().life).toBe(initial.life);
  }
  return formations.map(({ lane }) => lane);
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
  it('runs all three levels without requiring a collision, including hideout, shooter and reveal', () => {
    const run = start();
    expect(run.cues).toEqual([]);
    run.interact();
    run.step(-1);
    run.go(1000);
    run.interact();
    expect(run.frame().inventory.durability).toBe(3);
    expect(run.cues.filter((cue) => cue === 'axe')).toHaveLength(1);
    run.hit(1450);
    expect(run.frame().inventory.durability).toBe(3);
    run.lane(-1);
    run.interact();
    run.send({ type: 'calm' });
    run.go(1735);
    run.lane(1);
    run.interact();
    expect(run.frame()).toMatchObject({ stage: 'street', player: { lane: 1 } });
    run.lane(1);
    run.interact();
    expect(run.frame()).toMatchObject({ stage: 'street', player: { lane: 2 } });
    run.lane(-1);
    run.lane(-1);
    run.interact();
    expect(run.frame()).toMatchObject({
      stage: 'building',
      victims: 0,
      remaining: 240,
      inventory: { weapon: 'bottle', durability: 3 },
    });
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
    expect(run.cues.filter((cue) => cue === 'axe')).toHaveLength(1);
    run.lane(1);
    run.lane(-1);
    run.go(1020);
    run.interact();
    expect(run.frame().floor).toBe(1);
    run.go(700);
    run.interact();
    expect(run.frame().stage).toBe('apartment');
    expect(run.saves.map((save) => [save.level, save.victims])).toEqual([
      [2, 0],
      [3, 0],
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
      victims: 0,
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

  it('strikes an imagined actor only during a fracture and honors the attack cooldown', () => {
    const run = start('story', {
      ...checkpoint,
      level: 1,
      inventory: { weapon: 'axe', durability: 3, calmers: 0 },
      reality: { value: 100, fractures: 1, reality: 'fracture', cooldown: 0, remaining: 13 },
    });
    const internals = run.game as unknown as {
      actors: {
        id: number;
        x: number;
        lane: Lane;
        kind: 'civilian';
        hp: number;
        velocity: number;
        struck: boolean;
        touched: boolean;
        scored: boolean;
      }[];
    };
    internals.actors = [
      {
        id: 42,
        x: 270,
        lane: 1,
        kind: 'civilian',
        hp: 70,
        velocity: 0,
        struck: false,
        touched: false,
        scored: false,
      },
    ];
    run.hit(270);
    expect(run.frame().actors[0]).toMatchObject({ hp: 0, struck: true });
    expect(run.frame().victims).toBe(3);
    expect(run.frame().inventory.durability).toBe(2);
    run.hit(270);
    expect(run.frame().inventory.durability).toBe(2);
    run.game.dispose();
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

  it('only brings the police back through an elevator behind the player', () => {
    for (const elevatorX of [2300, 900]) {
      const run = start('story', checkpoint, () => 0, {
        ...world,
        building: { ...world.building, markers: [marker(1, 'elevator', elevatorX)] },
      });
      run.lane(-1);
      run.go(1600);
      const before = run.frame();
      expect(before.pursuer?.tracking).toBe(false);
      run.step(8.6 - before.elapsed);

      const after = run.frame();
      expect(after.elevatorOpen).toBe(true);
      expect(after.pursuer?.tracking).toBe(elevatorX < after.player.x);
      if (elevatorX > after.player.x) expect(after.pursuer?.x).toBe(before.pursuer?.x);
      else expect(after.pursuer?.x).toBeGreaterThan(elevatorX);
      run.game.dispose();
    }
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

  it('adds up to two hallway pedestrians beyond the elevator and resets on the next floor', () => {
    const run = start('story', { ...checkpoint, victims: 0 }, () => 0.99, {
      ...world,
      building: {
        length: 3100,
        floors: 2,
        markers: [
          marker(1, 'elevator', 900),
          marker(2, 'stairs', 2700),
          marker(3, 'elevator', 900, 1, 1),
          marker(4, 'exit', 2700, 1, 1),
        ],
      },
    });

    run.lane(-1);
    run.go(950);
    expect(run.frame().actors).toHaveLength(0);
    run.go(1100);
    expect(run.frame().actors.map(({ lane }) => lane)).toEqual([1]);
    run.go(2300);
    expect(run.frame().actors.map(({ lane }) => lane)).toEqual([1, 2]);

    run.go(2700);
    run.lane(1);
    run.interact();
    expect(run.frame().floor).toBe(1);
    run.lane(1);
    run.step(1.1);
    expect(run.frame().elevatorOpen).toBe(true);
    expect(run.frame().actors.map(({ lane }) => lane)).toEqual([1]);
    run.go(1100);
    expect(run.frame().actors.filter(({ x, lane }) => x > 1200 && lane === 0)).toHaveLength(1);
    run.game.dispose();
  });

  // TST-04.1.3.1 / TST-04.1.3.2: start high-pressure La Calle with the current opening.
  it('keeps a walkable corridor on the street, including two-lane transitions', () => {
    const run = start(
      'story',
      {
        ...checkpoint,
        level: 1,
        life: 100,
        victims: 0,
        reality: { value: 0, fractures: 5, reality: 'normal', cooldown: 0, remaining: 0 },
      },
      () => 0,
      { ...world, street: { ...world.street, length: 25000 } },
    );
    const routes = followCorridor(run, 32);
    expect(new Set(routes)).toEqual(new Set(lanes));
    expect(
      routes.some((lane, index) => index > 0 && Math.abs(lane - routes[index - 1]) === 2),
    ).toBe(true);
  });

  // TST-04.1.3.2 / TST-04.1.3.3: reach maximum spawn pressure in an uninterrupted run.
  it('keeps every transition walkable as Survivor reaches its highest density', () => {
    const run = start('survivor', undefined, () => 0);
    run.lane(-1);
    const routes = followCorridor(run, 26 * balance.survivor.waveSeconds);
    expect(run.frame().wave).toBeGreaterThanOrEqual(26);
    expect(new Set(routes)).toEqual(new Set(lanes));
    expect(
      routes.some((lane, index) => index > 0 && Math.abs(lane - routes[index - 1]) === 2),
    ).toBe(true);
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
    const corridors = followCorridor(run, 36);
    expect(new Set(corridors).size).toBe(3);
    expect(run.frame()).toMatchObject({ wave: 2, life: 100 });
    expect(run.frame().points).toBeGreaterThan(1500);
    run.step(240, 1);
    expect(run.frame().outcome).toBe('life');
    expect(run.results[0]).toMatchObject({ mode: 'survivor', outcome: 'life' });
  });
});
