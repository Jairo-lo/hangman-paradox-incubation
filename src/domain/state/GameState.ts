import { crowdInterval, crowdSpeed, CrowdGenerator } from '../ai/CrowdGenerator';
import { HideoutDoorLogic } from '../ai/HideoutDoorLogic';
import { PursuerLogic } from '../ai/PursuerLogic';
import { resolveStrike } from '../combat/CombatCalculator';
import type { CombatTarget } from '../combat/CombatCalculator';
import { InventorySystem } from '../combat/InventorySystem';
import type { InventorySnapshot } from '../combat/InventorySystem';
import { ShooterWaveLogic } from '../combat/ShooterWaveLogic';
import balance from '../config/balance.json';
import type { TypedEventBus } from '../events/TypedEventBus';
import { entryStages, LevelFlow } from '../progression/LevelFlow';
import type { Level, Mode, Stage } from '../progression/LevelFlow';
import { pointsFor } from '../progression/ScoreCalculator';
import { SurvivorModeManager } from '../progression/SurvivorModeManager';
import { InstabilityManager } from './InstabilityManager';
import { LaneMovementLogic, lanes } from './LaneMovementLogic';
import type { Direction, Lane } from './LaneMovementLogic';
import type { RealitySnapshot } from './RealityState';
import { isWorldStage } from './World';
import type { Marker, MarkerKind, World } from './World';

interface Actor extends CombatTarget {
  velocity: number;
  struck: boolean;
  touched: boolean;
  scored: boolean;
}
type Cue =
  | 'wake'
  | 'news'
  | 'lanes'
  | 'fracture'
  | 'recover'
  | 'pursuit'
  | 'entry'
  | 'doors'
  | 'axe'
  | 'shadow'
  | 'home'
  | 'refuge'
  | 'drawer'
  | 'shooter'
  | 'reveal';
export type Sound =
  | 'collision'
  | 'strike-bottle'
  | 'strike-branch'
  | 'strike-stone'
  | 'strike-axe'
  | 'shot'
  | 'pickup'
  | 'calmer'
  | 'door'
  | 'elevator'
  | 'glass'
  | 'fracture'
  | 'footstep';
export type Outcome = 'complete' | 'captured' | 'timeout' | 'life' | 'shooter';

export interface CampaignSave {
  level: Level;
  life: number;
  points: number;
  victims: number;
  reality: RealitySnapshot;
  inventory: InventorySnapshot;
}

export interface PlayResult {
  mode: Mode;
  level: Level;
  outcome: Outcome;
  seconds: number;
  score: number;
  victims: number;
  wave: number;
}

export type Command =
  | { type: 'lane'; direction: -1 | 1 }
  | { type: 'interact' }
  | { type: 'attack'; x: number; y: number }
  | { type: 'calm' }
  | { type: 'step'; seconds: number; direction: Direction; sprint: boolean };

export interface GameEvents {
  command: Command;
  frame: GameFrame;
  cue: Cue;
  sound: Sound;
  checkpoint: CampaignSave;
  result: PlayResult;
}

export interface GameFrame {
  stage: Stage;
  mode: Mode;
  life: number;
  victims: number;
  points: number;
  player: ReturnType<LaneMovementLogic['snapshot']>;
  reality: RealitySnapshot;
  inventory: InventorySnapshot;
  floor: number;
  floors: number;
  hidden: boolean;
  remaining: number | null;
  elapsed: number;
  wave: number;
  markers: (Marker & { state: 'closed' | 'available' | 'occupied' })[];
  nearby: MarkerKind | null;
  actors: Actor[];
  pursuer: ReturnType<PursuerLogic['snapshot']>;
  shooter: ReturnType<ShooterWaveLogic['snapshot']>;
  length: number;
  tutorial: 'collision' | 'survive' | 'done';
  outcome: Outcome | null;
  elevatorOpen: boolean;
  elevatorRemaining: number;
}

export class GameState {
  private readonly movement = new LaneMovementLogic();
  private readonly mind = new InstabilityManager();
  private readonly inventory = new InventorySystem();
  private readonly pursuer = new PursuerLogic();
  private readonly hideout = new HideoutDoorLogic();
  private readonly shooter = new ShooterWaveLogic();
  private readonly survival = new SurvivorModeManager();
  private readonly crowd: CrowdGenerator;
  private readonly flow: LevelFlow;
  private readonly off: () => void;
  private readonly used = new Set<number>();
  private survivorPickups: Marker[] = [];
  private nextPickup = 950;
  private actors: Actor[] = [];
  private life = 100;
  private points = 0;
  private victims = 0;
  private floor = 0;
  private elapsed = 0;
  private spawnIn = 0;
  private hallwaySpawnCount = 0;
  private crowdThreatPending = false;
  private attackIn = 0;
  private stepIn = 0;
  private invulnerable = 0;
  private elevatorOpen = 0;
  private serial = 0;
  private timer: number | null = null;
  private tutorial: GameFrame['tutorial'] = 'collision';
  private outcome: Outcome | null = null;
  private revealTime = 0;
  private reserved: Lane = 0;
  private readonly seenCues = new Set<Cue>();

  constructor(
    private readonly events: TypedEventBus<GameEvents>,
    private readonly world: World,
    private readonly mode: Mode,
    save?: CampaignSave,
    random?: () => number,
  ) {
    this.crowd = new CrowdGenerator(random);
    this.flow = new LevelFlow(mode === 'survivor' ? 'survivor' : entryStages[save?.level ?? 1]);
    if (mode === 'story' && save) {
      this.life = save.life;
      this.points = save.points;
      this.victims = save.victims;
      this.mind.restore(save.reality);
      this.inventory.restore(save.inventory);
    }
    this.off = events.on('command', (command) => {
      this.handle(command);
    });
    this.enter();
  }

  dispose(): void {
    this.off();
  }

  private area() {
    const stage = this.flow.stage;
    return this.world[isWorldStage(stage) ? stage : 'apartment'];
  }

  snapshot(): GameFrame {
    const survival = this.survival.snapshot();
    const markers = this.markers();
    return {
      stage: this.flow.stage,
      mode: this.mode,
      life: this.life,
      victims: this.victims,
      points: this.points,
      player: this.movement.snapshot(),
      reality: this.mind.snapshot(),
      inventory: this.inventory.snapshot(),
      floor: this.floor,
      floors: this.area().floors,
      hidden: this.hideout.hidden,
      remaining: this.timer,
      elapsed: this.mode === 'survivor' ? survival.elapsed : this.elapsed,
      wave: survival.wave,
      markers: markers.map((marker) => ({
        ...marker,
        state: this.hideout.state(marker.id, marker.available),
      })),
      nearby: isWorldStage(this.flow.stage) ? (this.nearest()?.kind ?? null) : null,
      actors: this.actors.map((actor) => ({ ...actor })),
      pursuer: this.pursuer.snapshot(),
      shooter: this.shooter.snapshot(),
      length: this.area().length,
      tutorial: this.tutorial,
      outcome: this.outcome,
      elevatorOpen: this.elevatorOpen > 0,
      elevatorRemaining: this.elevatorOpen,
    };
  }

  private handle(command: Command): void {
    if (this.flow.stage === 'complete' || this.flow.stage === 'defeat') return;
    switch (command.type) {
      case 'step':
        this.step(command.seconds, command.direction, command.sprint);
        break;
      case 'lane':
        if (isWorldStage(this.flow.stage) && !this.hideout.hidden)
          this.movement.switchLane(command.direction);
        break;
      case 'interact':
        this.interact();
        break;
      case 'attack':
        this.attack(command.x, command.y);
        break;
      case 'calm':
        if (isWorldStage(this.flow.stage) && this.inventory.consume()) {
          this.mind.calm();
          this.events.emit('sound', 'calmer');
        }
        break;
    }
    this.events.emit('frame', this.snapshot());
  }

  private enter(): void {
    const stage = this.flow.stage;
    this.actors = [];
    this.used.clear();
    this.pursuer.reset();
    this.hideout.reset();
    this.elapsed = 0;
    this.floor = 0;
    this.timer = null;
    this.spawnIn = 0;
    this.hallwaySpawnCount = 0;
    this.crowdThreatPending = false;
    this.elevatorOpen = 0;
    this.reserved = 0;
    this.movement.place({ x: 210, lane: 1 });
    if (stage === 'street') {
      const marker = this.area().markers.find((candidate) => candidate.kind === 'tutorial');
      if (marker) this.spawn(marker.x, marker.lane, 'civilian', 0);
      this.cue('wake');
    }
    if (stage === 'building') {
      this.timer = balance.campaign.buildingSeconds;
      this.pursuer.reset({ x: -280, lane: 1 });
      this.cue('entry');
    }
    if (stage === 'survivor') this.inventory.pick('branch');
    if (stage === 'shooter') this.cue('shooter');
    if (stage === 'reveal') {
      this.events.emit('sound', 'glass');
      this.cue('reveal');
    }
  }

  private transit(): void {
    const stage = this.flow.stage;
    if (stage === 'street' || stage === 'building' || stage === 'reveal') this.report('complete');
    this.flow.advance();
    if (this.flow.stage !== 'complete') {
      const elapsed = this.elapsed;
      this.enter();
      if (stage === 'apartment' || stage === 'shooter') this.elapsed = elapsed;
    } else {
      this.outcome = 'complete';
    }
    if (this.flow.stage === 'building' || this.flow.stage === 'apartment') {
      this.events.emit('checkpoint', {
        level: this.flow.level(),
        life: this.life,
        points: this.points,
        victims: this.victims,
        reality: this.mind.snapshot(),
        inventory: this.inventory.snapshot(),
      });
    }
  }

  private report(outcome: Outcome): void {
    const survival = this.survival.snapshot();
    this.events.emit('result', {
      mode: this.mode,
      level: this.flow.level(),
      outcome,
      seconds: this.mode === 'survivor' ? survival.elapsed : this.elapsed,
      score: this.points,
      victims: this.victims,
      wave: survival.wave,
    });
  }

  private defeat(outcome: Outcome): void {
    this.report(outcome);
    this.outcome = outcome;
    this.flow.defeat();
  }

  private cue(cue: Cue): void {
    if (this.seenCues.has(cue)) return;
    this.seenCues.add(cue);
    this.events.emit('cue', cue);
  }

  private step(seconds: number, direction: Direction, sprint: boolean): void {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    const stage = this.flow.stage;
    if (stage !== 'reveal') this.elapsed += seconds;
    if (stage === 'shooter') {
      this.shooter.tick(seconds);
      const { result } = this.shooter.snapshot();
      if (result === 'lost') this.defeat('shooter');
      if (result === 'won') {
        this.transit();
      }
      return;
    }
    if (stage === 'reveal') {
      this.revealTime += seconds;
      return;
    }
    this.attackIn -= seconds;
    this.invulnerable -= seconds;
    this.stepIn -= seconds;
    this.elevatorOpen = Math.max(0, this.elevatorOpen - seconds);
    this.hideout.tick(seconds);
    const previous = this.mind.snapshot().reality;
    this.mind.tick(seconds);
    const { reality } = this.mind.snapshot();

    if (previous !== reality && reality === 'normal') {
      this.crowdThreatPending = false;
      this.actors = this.actors.filter((actor) => actor.kind === 'civilian');
      if (stage === 'street' && this.tutorial === 'survive') {
        this.tutorial = 'done';
        // The stationary tutorial pedestrian has already served its purpose.
        this.actors = this.actors.filter((actor) => actor.velocity < 0);
        this.timer = balance.campaign.streetSeconds;
        this.pursuer.reset({ x: this.movement.snapshot().x - 780, lane: 1 });
        this.cue('recover');
        this.cue('pursuit');
      }
    }
    if (previous !== reality && reality === 'fracture') this.fractureCue();

    if (this.timer !== null) {
      this.timer = Math.max(0, this.timer - seconds);
      if (this.timer === 0) {
        this.defeat('timeout');
        return;
      }
    }
    const hidden = this.hideout.hidden;
    const limit = stage === 'survivor' ? Number.POSITIVE_INFINITY : this.area().length - 90;
    if (!hidden) this.movement.tick(seconds, direction, sprint, [100, limit]);
    const player = this.movement.snapshot();
    if (!hidden && direction !== 0 && this.stepIn <= 0) {
      this.events.emit('sound', 'footstep');
      this.stepIn = player.running ? 0.25 : 0.45;
    }
    if (stage === 'survivor') {
      this.points += this.survival.tick(seconds);
      this.stockSurvivor();
    }
    if (stage === 'street') {
      const tv = this.area().markers.find((marker) => marker.kind === 'tv');
      if (tv && Math.abs(player.x - tv.x) <= 680) this.cue('news');
      if (player.x > 1050) this.cue('lanes');
    }
    if (stage === 'building' && player.x > 780) this.cue('doors');
    if (stage === 'building' && player.x > 1450 && this.victims > 0) this.cue('shadow');
    if (stage === 'street' || stage === 'building' || stage === 'survivor') {
      this.updateCrowd(seconds, hidden);
      if (this.life === 0) {
        this.defeat('life');
        return;
      }
      if (
        this.pursuer.tick(seconds, player, hidden, this.mind.difficulty().pressure, this.victims)
      ) {
        this.defeat('captured');
      }
    }
  }

  private fractureCue(): void {
    this.cue('fracture');
    this.events.emit('sound', 'fracture');
    if (this.usesRotatingCrowd()) {
      // Put the threat in the next formation so a fracture never fills the open corridor.
      this.crowdThreatPending = true;
      return;
    }
    const player = this.movement.snapshot();
    this.spawn(player.x + 370, player.lane === this.reserved ? 1 : player.lane, 'imagined', -88);
  }

  private usesRotatingCrowd(): boolean {
    return (
      this.flow.stage === 'survivor' || (this.flow.stage === 'street' && this.tutorial === 'done')
    );
  }

  private spawnRotatingCrowd(
    playerX: number,
    fractured: boolean,
    density: number,
    wave: number,
    speed: number,
  ): void {
    const { lead, stagger } = balance.crowd;
    const reserved = this.crowd.nextReserved(density);
    const x = playerX + lead;
    const firstPossibleX = x - stagger;
    const minimumGap = this.crowd.minimumGap(reserved);
    if (this.actors.some((actor) => actor.hp > 0 && firstPossibleX - actor.x < minimumGap)) return;

    this.spawnIn = crowdInterval(density, wave);
    for (const lane of this.crowd.formation(density, reserved)) {
      const imagined = fractured && (this.crowdThreatPending || (this.serial + lane) % 3 === 0);
      this.spawn(x + (lane - 1) * stagger, lane, imagined ? 'imagined' : 'civilian', -speed);
      if (imagined) this.crowdThreatPending = false;
    }
  }

  private updateCrowd(seconds: number, hidden: boolean): void {
    const player = this.movement.snapshot();
    const fractured = this.mind.snapshot().reality === 'fracture';
    const stage = this.flow.stage;
    const { density, speed } = this.mind.difficulty();
    const wave = this.survival.snapshot().wave;
    const rotating = this.usesRotatingCrowd();
    const velocity = crowdSpeed(speed, wave);
    const rowDensity = Math.min(96, density + wave * 3);
    this.spawnIn -= seconds;
    if (this.spawnIn <= 0 && rotating) {
      this.spawnRotatingCrowd(player.x, fractured, rowDensity, wave, velocity);
    } else if (this.spawnIn <= 0) {
      const buildingFloor = stage === 'building' ? this.floor : 0;
      const buildingInterval = buildingFloor >= 2 ? 3 : buildingFloor === 1 ? 3.5 : 4.2;
      this.spawnIn =
        stage === 'building' ? buildingInterval : Math.max(0.65, 2.7 - density / 55 - wave / 23);
      if (stage !== 'street' || this.tutorial !== 'collision') {
        const elevator = this.area().markers.find(
          (marker) => marker.floor === this.floor && marker.kind === 'elevator',
        );
        const x = elevator ? elevator.x : player.x + 1400;
        const direction = !elevator || player.x < x ? -1 : 1;
        const floorDensity = Math.min(96, rowDensity + buildingFloor * 25);
        const row = this.crowd.row(floorDensity, this.reserved);
        // Upper floors always get a group, with the reserved lane kept clear.
        if (buildingFloor > 0 && row.length === 0) row.push(this.reserved === 1 ? 0 : 1);
        if (elevator && row.length > 0) {
          this.elevatorOpen = 1.25;
          this.events.emit('sound', 'elevator');
          if (
            this.victims >= 2 &&
            !this.pursuer.snapshot()?.tracking &&
            Math.abs(x - player.x) > 340
          ) {
            this.pursuer.reset({ x, lane: row[0] });
          }
        }
        for (const lane of row) {
          this.spawn(
            x + (lane - 1) * 32,
            lane,
            fractured && (this.serial + lane) % 3 === 0 ? 'imagined' : 'civilian',
            direction * velocity,
          );
        }
      }
    }

    if (stage === 'building') this.spawnBuildingHallwayPedestrian(player.x, velocity);

    for (const actor of this.actors) {
      if (actor.hp <= 0) continue;
      // A shared speed keeps formations from overtaking when difficulty changes.
      if (rotating && actor.velocity < 0) actor.velocity = -velocity;
      actor.x += actor.velocity * seconds;
      const gap = actor.x - player.x;
      if (gap < -85 && !actor.touched && !actor.scored && actor.velocity < 0 && !hidden) {
        actor.scored = true;
        this.points += pointsFor('evade', this.mode === 'survivor');
      }
      if (
        hidden ||
        actor.lane !== player.lane ||
        Math.abs(gap) >= balance.crowd.contactRadius ||
        this.invulnerable > 0 ||
        actor.touched
      )
        continue;
      actor.touched = true;
      this.invulnerable = 0.6;
      if (actor.kind === 'imagined') {
        this.life = Math.max(0, this.life - 14);
      } else {
        const first = stage === 'street' && this.tutorial === 'collision';
        if (first) this.tutorial = 'survive';
        const before = this.mind.snapshot().reality;
        this.mind.collide(first);
        this.life = Math.max(0, this.life - (first ? 0 : 4));
        if (before === 'normal' && this.mind.snapshot().reality === 'fracture') this.fractureCue();
      }
      this.events.emit('sound', 'collision');
    }
    this.actors = this.actors.filter((actor) => Math.abs(actor.x - player.x) < 2100);
  }

  private spawnBuildingHallwayPedestrian(playerX: number, velocity: number): void {
    const spawnCount = 2;
    if (this.hallwaySpawnCount >= spawnCount) return;

    const markers = this.area().markers;
    const elevator = markers.find(
      (marker) => marker.floor === this.floor && marker.kind === 'elevator',
    );
    const destination = markers.find(
      (marker) => marker.floor === this.floor && (marker.kind === 'stairs' || marker.kind === 'exit'),
    );
    if (!elevator || !destination || destination.x <= elevator.x) return;

    const fraction = (this.hallwaySpawnCount + 1) / (spawnCount + 1);
    const x = elevator.x + (destination.x - elevator.x) * fraction;
    if (playerX <= elevator.x || playerX < x - 520) return;

    const available = lanes.filter((lane) => lane !== this.reserved);
    this.spawn(x, available[this.hallwaySpawnCount], 'civilian', -velocity);
    this.hallwaySpawnCount += 1;
  }

  private spawn(x: number, lane: Lane, kind: Actor['kind'], velocity: number): void {
    this.actors.push({
      id: this.serial++,
      x,
      lane,
      kind,
      velocity,
      hp: kind === 'civilian' ? 70 : 60,
      struck: false,
      touched: false,
      scored: false,
    });
  }

  private markers(): Marker[] {
    const candidates = this.mode === 'survivor' ? this.survivorPickups : this.area().markers;
    return candidates.filter((marker) => marker.floor === this.floor && !this.used.has(marker.id));
  }

  private stockSurvivor(): void {
    const { x } = this.movement.snapshot();
    const kinds = ['calmer', 'bottle', 'stone', 'branch', 'axe'] as const;
    while (this.nextPickup < x + 1800) {
      const index = Math.floor(this.nextPickup / 950) - 1;
      this.survivorPickups.push({
        id: index,
        kind: kinds[index % kinds.length],
        lane: index % 3 === 2 ? 2 : 0,
        x: this.nextPickup,
        floor: 0,
        available: true,
        label: 0,
      });
      this.nextPickup += 950;
    }
    this.survivorPickups = this.survivorPickups.filter((marker) => {
      if (marker.x >= x - 2400) return true;
      this.used.delete(marker.id);
      return false;
    });
  }

  private nearest(): Marker | undefined {
    const player = this.movement.snapshot();
    return this.markers()
      .filter(
        (marker) =>
          marker.lane === player.lane &&
          marker.kind !== 'tutorial' &&
          marker.kind !== 'tv' &&
          marker.kind !== 'lamp' &&
          marker.kind !== 'elevator' &&
          Math.abs(marker.x - player.x) <= 112,
      )
      .sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
  }

  private interact(): void {
    const stage = this.flow.stage;
    if (stage === 'reveal' && this.revealTime >= 1) {
      this.transit();
      return;
    }
    if (!isWorldStage(stage)) return;
    const marker = this.nearest();
    if (!marker) return;
    switch (marker.kind) {
      case 'door':
        if (this.hideout.use(marker.id, marker.available)) this.events.emit('sound', 'door');
        break;
      case 'stairs':
        if (this.floor + 1 < this.area().floors) {
          this.floor += 1;
          this.actors = [];
          this.elevatorOpen = 0;
          this.spawnIn = 1;
          this.hallwaySpawnCount = 0;
          this.reserved = this.floor % 2 === 0 ? 0 : 2;
          this.movement.place({ x: 210, lane: 1 });
          this.pursuer.reset({ x: 105 - 360, lane: 1 });
          this.events.emit('sound', 'door');
        }
        break;
      case 'exit':
        if (stage === 'street' && this.tutorial !== 'done') break;
        if (stage === 'building') this.cue('home');
        this.transit();
        break;
      case 'drawer':
        this.cue('drawer');
        this.transit();
        break;
      case 'axe':
      case 'bottle':
      case 'branch':
      case 'stone':
      case 'calmer':
        if (this.inventory.pick(marker.kind)) {
          this.used.add(marker.id);
          if (marker.kind === 'axe') this.cue('axe');
          this.events.emit('sound', 'pickup');
        }
        break;
      default:
        break;
    }
  }

  private attack(x: number, y: number): void {
    if (this.flow.stage === 'shooter') {
      this.shooter.fire(x, y);
      this.events.emit('sound', 'shot');
      return;
    }
    if (this.attackIn > 0) return;
    if (
      !isWorldStage(this.flow.stage) ||
      this.hideout.hidden ||
      this.mind.snapshot().reality !== 'fracture'
    )
      return;
    const { weapon } = this.inventory.snapshot();
    if (!weapon) return;
    const strike = resolveStrike('fracture', weapon, this.movement.snapshot(), x, this.actors);
    this.attackIn = 0.26;
    this.inventory.swing();
    this.events.emit('sound', ('strike-' + weapon) as Sound);
    if (!strike) return;
    const { target } = strike;
    target.hp = strike.remaining;
    if (target.kind === 'civilian') {
      if (!target.struck) {
        target.struck = true;
        this.victims += 1;
        this.points += pointsFor('civilian', this.mode === 'survivor');
        this.survival.victim();
      }
      if (target.hp === 0) this.mind.defeatCivilian();
    } else if (target.hp === 0) {
      this.points += pointsFor('red', this.mode === 'survivor');
    }
  }
}
