import { describe, expect, it, vi } from 'vitest';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';
import { InstabilityManager } from '../../src/domain/state/InstabilityManager';
import { LaneMovementLogic, lanes } from '../../src/domain/state/LaneMovementLogic';
import { CrowdGenerator } from '../../src/domain/ai/CrowdGenerator';
import { PursuerLogic } from '../../src/domain/ai/PursuerLogic';
import { HideoutDoorLogic } from '../../src/domain/ai/HideoutDoorLogic';
import { InventorySystem } from '../../src/domain/combat/InventorySystem';
import { resolveStrike } from '../../src/domain/combat/CombatCalculator';
import { ShooterWaveLogic } from '../../src/domain/combat/ShooterWaveLogic';
import { LevelFlow } from '../../src/domain/progression/LevelFlow';
import { SurvivorModeManager } from '../../src/domain/progression/SurvivorModeManager';
import { pointsFor, pointsForWave } from '../../src/domain/progression/ScoreCalculator';
import balance from '../../src/domain/config/balance.json';

describe('TypedEventBus', () => {
  // Trazabilidad de la suite. REQ-01.1.2 · CA-01.1.2.1 · TSK-01.1.2.1 · TST-01.1.2.1
  // Trazabilidad del caso. REQ-01.1.2 · CA-01.1.2.1 · TSK-01.1.2.1 · TST-01.1.2.1
  it('delivers typed events independently and allows a listener to unsubscribe during delivery', () => {
    const bus = new TypedEventBus<{ number: number; text: string }>();
    const see = vi.fn();
    const stop = bus.on('number', (value) => {
      see(value);
      stop();
    });
    bus.on('number', (value) => {
      see(value * 2);
    });
    bus.emit('text', 'text');
    bus.emit('number', 3);
    bus.emit('number', 4);
    expect(see.mock.calls).toEqual([[3], [6], [8]]);
  });
});

describe('instability and movement', () => {
  // Trazabilidad de la suite. REQ-03.1.1 · CA-03.1.1.1 · TSK-03.1.1.1 · TST-03.1.1.1
  // Trazabilidad de la suite. REQ-03.1.1 · CA-03.1.1.2 · TSK-03.1.1.2 · TST-03.1.1.2
  // Trazabilidad de la suite. REQ-02.1.1 · CA-02.1.1.1 · TSK-02.1.1.1 · TST-02.1.1.1
  // Trazabilidad del caso. REQ-03.1.1 · CA-03.1.1.1 · TSK-03.1.1.1 · TST-03.1.1.1
  it('forces the tutorial, caps the meter, recovers to 35 and honors cooldown', () => {
    const mind = new InstabilityManager();
    expect(mind.difficulty()).toEqual(balance.difficulty[0]);
    mind.calm();
    expect(mind.snapshot().value).toBe(0);
    mind.collide();
    expect(mind.snapshot().value).toBe(20);
    mind.collide(true);
    mind.collide(true);
    expect(mind.snapshot()).toMatchObject({ value: 100, fractures: 1, reality: 'fracture' });
    mind.tick(0);
    mind.tick(-2);
    mind.tick(Number.NaN);
    expect(mind.snapshot().remaining).toBe(13);
    mind.calm();
    mind.defeatCivilian();
    expect(mind.snapshot().value).toBe(85);
    mind.tick(1);
    expect(mind.snapshot().remaining).toBe(12);
    mind.tick(12);
    expect(mind.snapshot()).toMatchObject({ value: 35, reality: 'normal', cooldown: 5 });
    mind.collide(true);
    expect(mind.snapshot()).toMatchObject({ value: 55, reality: 'normal', fractures: 1 });
    for (let i = 0; i < 3; i++) mind.collide();
    expect(mind.snapshot()).toMatchObject({ value: 100, reality: 'normal' });
    mind.tick(4);
    expect(mind.snapshot().reality).toBe('normal');
    mind.tick(1);
    expect(mind.snapshot().fractures).toBe(2);
    mind.tick(13);
    mind.collide();
    mind.calm();
    mind.tick(5);
    expect(mind.snapshot()).toMatchObject({ reality: 'normal', cooldown: 0, fractures: 2 });
  });

  // Trazabilidad del caso. REQ-03.1.1 · CA-03.1.1.2 · TSK-03.1.1.2 · TST-03.1.1.2
  it('enters fracture at threshold and saturates the difficulty table', () => {
    const mind = new InstabilityManager();
    for (let i = 0; i < 5; i++) mind.collide();
    expect(mind.snapshot().reality).toBe('fracture');
    for (let i = 0; i < balance.difficulty.length; i++) {
      mind.restore({ ...mind.snapshot(), fractures: i });
      expect(mind.difficulty()).toEqual(balance.difficulty[i]);
    }
    mind.restore({ ...mind.snapshot(), fractures: -3 });
    expect(mind.difficulty()).toEqual(balance.difficulty[0]);
    mind.restore({ ...mind.snapshot(), fractures: 99 });
    expect(mind.difficulty()).toEqual({ density: 85, speed: 75, pressure: 80 });
  });

  // Trazabilidad del caso. REQ-02.1.1 · CA-02.1.1.1 · TSK-02.1.1.1 · TST-02.1.1.1
  it('uses discrete lanes and independent stamina with exhaustion and bounds', () => {
    const motion = new LaneMovementLogic();
    motion.switchLane(-1);
    motion.switchLane(-1);
    expect(motion.snapshot()).toMatchObject({ lane: 0, stamina: 100 });
    motion.switchLane(1);
    motion.switchLane(1);
    motion.switchLane(1);
    expect(motion.snapshot()).toMatchObject({ lane: 2, stamina: 100 });
    motion.place({ x: 100, lane: 1 });
    motion.tick(0.5, 1, true, [0, 600]);
    expect(motion.snapshot()).toMatchObject({ x: 282.5, stamina: 86, running: true });
    motion.tick(4, 1, true, [0, 600]);
    expect(motion.snapshot()).toMatchObject({ x: 600, stamina: 0 });
    motion.tick(0.5, -1, true, [0, 600]);
    expect(motion.snapshot()).toMatchObject({ x: 482.5, stamina: 10.5, running: false });
    motion.tick(1, 0, true, [0, 600]);
    motion.tick(3, -1, true, [0, 600]);
    expect(motion.snapshot()).toMatchObject({ x: 0, running: true });
    motion.tick(20, 0, false, [0, 600]);
    expect(motion.snapshot().stamina).toBe(100);
  });

  // REQ-02.1.1 · CA-02.1.1.2 · TSK-02.1.1.2 · TST-02.1.1.2
  it('restarts sprint only after crossing the recovery threshold', () => {
    const motion = new LaneMovementLogic();
    motion.place({ x: 500, lane: 1 });
    motion.tick(4, 1, true, [0, 5000]);
    expect(motion.snapshot().stamina).toBe(0);

    motion.tick(1, 0, false, [0, 5000]);
    motion.tick(2 / 21, 0, false, [0, 5000]);
    expect(motion.snapshot().stamina).toBeCloseTo(23);
    motion.tick(0.1, 1, true, [0, 5000]);
    expect(motion.snapshot()).toMatchObject({ running: false, lane: 1 });

    motion.tick(0.1, 0, false, [0, 5000]);
    expect(motion.snapshot().stamina).toBeGreaterThanOrEqual(balance.movement.restartSprintAt);
    motion.tick(0.1, -1, true, [0, 5000]);
    expect(motion.snapshot().running).toBe(true);
    motion.tick(0.1, 0, false, [0, 5000]);
    expect(motion.snapshot().running).toBe(false);
    motion.tick(0.1, 1, true, [0, 5000]);
    expect(motion.snapshot().running).toBe(true);
  });
});

describe('crowd, hideouts and pursuit', () => {
  // Trazabilidad de la suite. REQ-04.1.1 · CA-04.1.1.1 · TSK-04.1.1.1 · TST-04.1.1.1
  // Trazabilidad de la suite. REQ-04.2.2 · CA-04.2.2.1 · TSK-04.2.2.1 · TST-04.2.2.1
  // Trazabilidad de la suite. REQ-04.2.1 · CA-04.2.1.2 · TSK-04.2.1.2 · TST-04.2.1.2
  // Trazabilidad del caso. REQ-04.1.1 · CA-04.1.1.1 · TSK-04.1.1.1 · TST-04.1.1.1
  it('preserves one continuous reserved lane for every formation at every density', () => {
    const dense = new CrowdGenerator(() => 0);
    const sparse = new CrowdGenerator(() => 0.99);
    for (const reserved of lanes) {
      for (const { density } of balance.difficulty) {
        expect(dense.row(density, reserved)).toEqual(lanes.filter((lane) => lane !== reserved));
        expect(sparse.row(density, reserved)).toEqual([]);
      }
    }
    expect(new CrowdGenerator().row(100, 1)).toEqual([0, 2]);
  });

  // REQ-04.1.1 · CA-04.1.1.2 · TSK-04.1.1.2 · TST-04.1.1.2
  it.each([1, 17, 42, 99])('keeps a continuous corridor at high density with seed %i', (seed) => {
    let state = seed;
    const crowd = new CrowdGenerator(() => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    });

    for (const reserved of lanes) {
      const occupied = new Set(lanes.flatMap(() => crowd.row(96, reserved)));
      expect(occupied.has(reserved)).toBe(false);
    }
  });

  // Trazabilidad del caso. REQ-04.2.2 · CA-04.2.2.1 · TSK-04.2.2.1 · TST-04.2.2.1
  it('expires hideouts and allows leaving them, but refuses a closed door', () => {
    const door = new HideoutDoorLogic();
    expect(door.state(1, false)).toBe('closed');
    expect(door.state(1, true)).toBe('available');
    expect(door.use(1, false)).toBe(false);
    expect(door.use(1, true)).toBe(true);
    expect(door.state(1, true)).toBe('occupied');
    expect(door.use(1, true)).toBe(true);
    expect(door.hidden).toBe(false);
    expect(door.use(1, true)).toBe(false);
    door.tick(3);
    expect(door.use(1, true)).toBe(true);
    door.tick(1);
    expect(door.hidden).toBe(true);
    door.tick(balance.campaign.hideSeconds);
    expect(door.hidden).toBe(false);
  });

  // Trazabilidad del caso. REQ-04.2.1 · CA-04.2.1.2 · TSK-04.2.1.2 · TST-04.2.1.2
  it('follows the same player across lanes, loses sight in hiding and detects capture', () => {
    const pursuer = new PursuerLogic();
    const position = { x: 250, lane: 2 } as const;
    expect(pursuer.tick(1, position, false, 10, 0)).toBe(false);
    expect(pursuer.snapshot()).toBeNull();
    pursuer.reset({ x: 10, lane: 1 });
    expect(pursuer.tick(1, position, true, 10, 0)).toBe(false);
    expect(pursuer.snapshot()).toEqual({ x: 10, lane: 1, tracking: false });
    expect(pursuer.tick(0.5, position, false, 10, 0)).toBe(false);
    expect(pursuer.snapshot()?.lane).toBe(1);
    expect(pursuer.tick(2, position, false, 80, 8)).toBe(true);
    expect(pursuer.snapshot()).toEqual({ ...position, tracking: true });
    expect(pursuer.tick(2, { x: 9999, lane: 2 }, false, 10, 0)).toBe(false);
    pursuer.reset();
    expect(pursuer.snapshot()).toBeNull();
  });

  it('matches player speed with catch-up pressure, surges when player stops, and weaves lanes rapidly', () => {
    const pursuer = new PursuerLogic();
    pursuer.reset({ x: 100, lane: 0 });

    // Moving player (sprint 365 px/s): pursuer accelerates with catch-up and matches pace.
    let playerX = 650;
    for (let i = 0; i < 60; i += 1) {
      playerX += 365 / 30;
      expect(pursuer.tick(1 / 30, { x: playerX, lane: 2 }, false, 20, 0)).toBe(false);
    }
    const afterSprint = pursuer.snapshot();
    expect(afterSprint).not.toBeNull();
    expect(afterSprint?.lane).toBe(2);
    expect(playerX - (afterSprint?.x ?? 0)).toBeLessThan(500);

    // Player stops abruptly: pursuer surges aggressively and captures quickly.
    let captured = false;
    for (let i = 0; i < 45 && !captured; i += 1) {
      captured = pursuer.tick(1 / 30, { x: playerX, lane: 2 }, false, 20, 0);
    }
    expect(captured).toBe(true);

    // Non-positive delta is handled safely without moving.
    const frozen = pursuer.snapshot();
    expect(pursuer.tick(0, { x: playerX, lane: 2 }, false, 20, 0)).toBe(true);
    expect(pursuer.snapshot()).toEqual(frozen);
  });

  it('knocks back and halts the pursuer for 1 second whenever he collides with a living civilian', () => {
    const pursuer = new PursuerLogic();
    pursuer.reset({ x: 300, lane: 1 });
    const playerAhead = { x: 700, lane: 1 } as const;

    // Imagined threats and knocked-out civilians do not stun the pursuer.
    const ignored = [
      { id: 1, x: 310, lane: 1 as const, kind: 'imagined' as const, hp: 50 },
      { id: 2, x: 310, lane: 1 as const, kind: 'civilian' as const, hp: 0 },
    ];
    expect(pursuer.tick(0.2, playerAhead, false, 20, 0, ignored)).toBe(false);
    const advancedX = pursuer.snapshot()?.x ?? 0;
    expect(advancedX).toBeGreaterThan(300);

    // Living civilian on the same lane knocks the pursuer back 70 px and pauses him for 1 s.
    const firstCivilian = [
      { id: 10, x: advancedX + 10, lane: 1 as const, kind: 'civilian' as const, hp: 70 },
    ];
    expect(pursuer.tick(0.1, playerAhead, false, 20, 0, firstCivilian)).toBe(false);
    const knockedX = pursuer.snapshot()?.x ?? 0;
    expect(knockedX).toBeCloseTo(advancedX - 70, 5);

    // During the 1 s halt, the pursuer stays stopped while the player widens the gap.
    expect(pursuer.tick(0.5, { x: 850, lane: 1 }, false, 20, 0, firstCivilian)).toBe(false);
    expect(pursuer.snapshot()?.x).toBeCloseTo(knockedX, 5);
    expect(pursuer.tick(0.5, { x: 1000, lane: 1 }, false, 20, 0, firstCivilian)).toBe(false);
    expect(pursuer.snapshot()?.x).toBeCloseTo(knockedX, 5);

    // Once the 1 s halt finishes, he resumes chasing past the first civilian.
    expect(pursuer.tick(0.2, { x: 1050, lane: 1 }, false, 20, 0, firstCivilian)).toBe(false);
    const resumedX = pursuer.snapshot()?.x ?? 0;
    expect(resumedX).toBeGreaterThan(knockedX);

    // Colliding with a second civilian while chasing left knocks him back to the right as well.
    const secondCivilian = [
      { id: 11, x: resumedX - 10, lane: 1 as const, kind: 'civilian' as const, hp: 70 },
    ];
    expect(pursuer.tick(0.1, { x: resumedX - 200, lane: 1 }, false, 20, 0, secondCivilian)).toBe(
      false,
    );
    expect(pursuer.snapshot()?.x).toBeCloseTo(resumedX + 70, 5);
  });

  it('knocks back and halts the pursuer for 1 second whenever he collides with a living civilian', () => {
    const pursuer = new PursuerLogic();
    pursuer.reset({ x: 300, lane: 1 });
    const playerAhead = { x: 700, lane: 1 } as const;

    // Imagined threats and knocked-out civilians do not stun the pursuer.
    const ignored = [
      { id: 1, x: 310, lane: 1 as const, kind: 'imagined' as const, hp: 50 },
      { id: 2, x: 310, lane: 1 as const, kind: 'civilian' as const, hp: 0 },
    ];
    expect(pursuer.tick(0.2, playerAhead, false, 20, 0, ignored)).toBe(false);
    const advancedX = pursuer.snapshot()?.x ?? 0;
    expect(advancedX).toBeGreaterThan(300);

    // Living civilian on the same lane knocks the pursuer back 70 px and pauses him for 1 s.
    const firstCivilian = [
      { id: 10, x: advancedX + 10, lane: 1 as const, kind: 'civilian' as const, hp: 70 },
    ];
    expect(pursuer.tick(0.1, playerAhead, false, 20, 0, firstCivilian)).toBe(false);
    const knockedX = pursuer.snapshot()?.x ?? 0;
    expect(knockedX).toBeCloseTo(advancedX - 70, 5);

    // During the 1 s halt, the pursuer stays stopped while the player widens the gap.
    expect(pursuer.tick(0.5, { x: 850, lane: 1 }, false, 20, 0, firstCivilian)).toBe(false);
    expect(pursuer.snapshot()?.x).toBeCloseTo(knockedX, 5);
    expect(pursuer.tick(0.5, { x: 1000, lane: 1 }, false, 20, 0, firstCivilian)).toBe(false);
    expect(pursuer.snapshot()?.x).toBeCloseTo(knockedX, 5);

    // Once the 1 s halt finishes, he resumes chasing past the first civilian.
    expect(pursuer.tick(0.2, { x: 1050, lane: 1 }, false, 20, 0, firstCivilian)).toBe(false);
    const resumedX = pursuer.snapshot()?.x ?? 0;
    expect(resumedX).toBeGreaterThan(knockedX);

    // Colliding with a second civilian while chasing left knocks him back to the right as well.
    const secondCivilian = [
      { id: 11, x: resumedX - 10, lane: 1 as const, kind: 'civilian' as const, hp: 70 },
    ];
    expect(pursuer.tick(0.1, { x: resumedX - 200, lane: 1 }, false, 20, 0, secondCivilian)).toBe(
      false,
    );
    expect(pursuer.snapshot()?.x).toBeCloseTo(resumedX + 70, 5);
  });
});

describe('combat, progression and score', () => {
  // Trazabilidad de la suite. REQ-02.2.1 · CA-02.2.1.2 · TSK-02.2.1.2 · TST-02.2.1.2
  // Trazabilidad de la suite. REQ-02.2.1 · CA-02.2.1.1 · TSK-02.2.1.1 · TST-02.2.1.1
  // Trazabilidad de la suite. REQ-01.2.2 · CA-01.2.2.1 · TSK-01.2.2.1 · TST-01.2.2.1
  // Trazabilidad de la suite. REQ-01.2.1 · CA-01.2.1.1 · TSK-01.2.1.1 · TST-01.2.1.1
  // Trazabilidad de la suite. REQ-02.2.2 · CA-02.2.2.1 · TSK-02.2.2.1 · TST-02.2.2.1
  // Trazabilidad del caso. REQ-02.2.1 · CA-02.2.1.2 · TSK-02.2.1.2 · TST-02.2.1.2
  it('changes weapons, spends durability and limits calmers', () => {
    const inventory = new InventorySystem();
    inventory.swing();
    expect(inventory.consume()).toBe(false);
    for (let i = 0; i < 3; i++) expect(inventory.pick('calmer')).toBe(true);
    expect(inventory.pick('calmer')).toBe(false);
    expect(inventory.consume()).toBe(true);
    inventory.pick('bottle');
    inventory.swing();
    expect(inventory.snapshot().durability).toBe(2);
    inventory.pick('stone');
    inventory.swing();
    expect(inventory.snapshot()).toEqual({ weapon: null, calmers: 2, durability: 0 });
    inventory.restore({ weapon: 'axe', calmers: 1, durability: 5 });
    expect(inventory.snapshot()).toMatchObject({ weapon: 'axe', calmers: 1 });
    inventory.restore({ weapon: 'bottle', calmers: 20, durability: 20 });
    expect(inventory.snapshot()).toEqual({ weapon: 'bottle', durability: 3, calmers: 3 });
    inventory.restore({ weapon: 'axe', calmers: Number.NaN, durability: 0 });
    inventory.swing();
    expect(inventory.snapshot()).toEqual({ weapon: null, durability: 0, calmers: 0 });
    inventory.restore({ weapon: null, calmers: -2, durability: Number.NaN });
    expect(inventory.snapshot()).toEqual({ weapon: null, durability: 0, calmers: 0 });
  });

  // Trazabilidad del caso. REQ-02.2.1 · CA-02.2.1.1 · TSK-02.2.1.1 · TST-02.2.1.1
  it('blocks combat normally and honors range, lane, direction and remaining life', () => {
    const player = { x: 300, lane: 1 } as const;
    const target = { id: 1, x: 350, lane: 1, hp: 70, kind: 'civilian' } as const;
    expect(resolveStrike('normal', 'axe', player, 350, [target])).toBeNull();
    expect(resolveStrike('fracture', null, player, 350, [target])).toBeNull();
    expect(resolveStrike('fracture', 'axe', player, player.x, [target])).toBeNull();
    expect(resolveStrike('fracture', 'axe', player, 250, [target])).toBeNull();
    expect(
      resolveStrike('fracture', 'axe', player, 450, [
        { ...target, hp: 0 },
        { ...target, x: 550 },
        { ...target, lane: 0 },
      ]),
    ).toBeNull();
    expect(
      resolveStrike('fracture', 'bottle', player, 350, [target, { ...target, id: 2, x: 359 }]),
    ).toEqual({ target, remaining: 25 });
    expect(resolveStrike('fracture', 'axe', player, 350, [target])?.remaining).toBe(0);
  });

  // Trazabilidad del caso. REQ-01.2.2 · CA-01.2.2.1 · TSK-01.2.2.1 · TST-01.2.2.1
  it('keeps survivor waves independent and calculates each positive and negative score', () => {
    expect(pointsFor('evade', false)).toBe(0);
    expect(pointsFor('evade', true)).toBe(10);
    expect(pointsFor('civilian', true)).toBe(-500);
    expect(pointsFor('red', false)).toBe(100);
    expect(pointsForWave(true)).toBe(1500);
    const survivor = new SurvivorModeManager();
    expect(survivor.tick(35)).toBe(0);
    survivor.victim();
    expect(survivor.tick(1)).toBe(500);
    expect(survivor.tick(72)).toBe(3000);
    expect(survivor.snapshot()).toEqual({ elapsed: 108, wave: 4 });
  });

  // Trazabilidad del caso. REQ-01.2.1 · CA-01.2.1.1 · TSK-01.2.1.1 · TST-01.2.1.1
  it('covers all campaign transitions and locks terminal stages', () => {
    const flow = new LevelFlow('street');
    expect(flow.level()).toBe(1);
    expect(flow.advance()).toBe('building');
    expect(flow.level()).toBe(2);
    for (const stage of ['apartment', 'shooter', 'reveal', 'complete', 'complete']) {
      expect(flow.advance()).toBe(stage);
      expect(flow.level()).toBe(3);
    }
    const survivor = new LevelFlow('survivor');
    expect(survivor.level()).toBe(1);
    expect(survivor.advance()).toBe('survivor');
    survivor.defeat();
    expect(survivor.stage).toBe('defeat');
  });

  // Trazabilidad del caso. REQ-02.2.2 · CA-02.2.2.1 · TSK-02.2.2.1 · TST-02.2.2.1
  it('runs all shooter waves with separate score and ends on repeated misses', () => {
    const shooter = new ShooterWaveLogic();
    expect(shooter.fire(1, 1)).toBe(false);
    for (let i = 0; i < 170; i++) {
      shooter.tick(0.2);
      for (const target of shooter.snapshot().targets)
        expect(shooter.fire(target.x, target.y)).toBe(true);
    }
    expect(shooter.snapshot()).toMatchObject({ result: 'won', hits: 18, life: 100, wave: 3 });
    expect(shooter.fire(425, 505)).toBe(false);
    const lose = new ShooterWaveLogic();
    for (let i = 0; i < 120; i++) lose.tick(0.25);
    expect(lose.snapshot()).toMatchObject({ life: 0, result: 'lost' });
  });

  // REQ-02.2.2 · CA-02.2.2.2 · TSK-02.2.2.2 · TST-02.2.2.2
  it('uses the visible target boundary and records one hit per shot', () => {
    const shooter = new ShooterWaveLogic();
    shooter.tick(0.5);
    const [target] = shooter.snapshot().targets;
    const radius = 85 + target.ttl * 7;
    expect(shooter.fire(target.x + radius + 0.01, target.y)).toBe(false);
    expect(shooter.fire(target.x + radius - 0.01, target.y)).toBe(true);
    expect(shooter.fire(target.x, target.y)).toBe(false);
    expect(shooter.snapshot()).toMatchObject({ hits: 1, targets: [] });

    const aged = new ShooterWaveLogic();
    aged.tick(0.5);
    aged.tick(2);
    const [olderTarget] = aged.snapshot().targets;
    expect(aged.fire(olderTarget.x + 95, olderTarget.y)).toBe(false);
    expect(aged.fire(olderTarget.x + 85, olderTarget.y)).toBe(true);
  });
});
