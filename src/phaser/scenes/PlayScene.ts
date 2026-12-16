import Phaser from 'phaser';
import { shooterHitRadius } from '../../domain/combat/ShooterWaveLogic';
import type { GameFrame, GameEvents } from '../../domain/state/GameState';
import type { Direction } from '../../domain/state/LaneMovementLogic';
import { HEIGHT, WIDTH, laneY } from '../config/LaneConstants';
import {
  APARTMENT_NORMAL_LAYOUT,
  APARTMENT_PSYCHOSIS_LAYOUT,
  SHOOTER_DIALOGUE_POS,
} from '../config/RoomLayout';
import { PlayerSprite } from '../entities/PlayerSprite';
import { PedestrianEntity } from '../entities/PedestrianEntity';
import { PursuerEntity } from '../entities/PursuerEntity';
import { InteractableItems } from '../entities/InteractableItem';
import type { GameApp } from '../GameApp';
import { DialogueBubbleRenderer } from '../systems/DialogueBubbleRenderer';
import { PostFXPipeline } from '../systems/PostFXPipeline';
import { DamageFeedback } from '../systems/DamageFeedback';

type Area = 'street' | 'building' | 'apartment';

class PlayScene extends Phaser.Scene {
  private app!: GameApp;
  private frame!: GameFrame;
  private normal: Phaser.GameObjects.TileSprite[] = [];
  private fracture: Phaser.GameObjects.TileSprite[] = [];
  private normalRoomBackdrop?: Phaser.GameObjects.Graphics;
  private roomBackdrop?: Phaser.GameObjects.Graphics;
  private psychosisRoom?: Phaser.GameObjects.Image;
  private player!: PlayerSprite;
  private pursuer!: PursuerEntity;
  private interactions!: InteractableItems;
  private bubbles!: DialogueBubbleRenderer;
  private fx!: PostFXPipeline;
  private feedback!: DamageFeedback;
  private effects!: Phaser.GameObjects.Graphics;
  private reticle!: Phaser.GameObjects.Image;
  private pistol!: Phaser.GameObjects.Image;
  private cuy!: Phaser.GameObjects.Image;
  private actors = new Map<number, PedestrianEntity>();
  private targets = new Map<number, Phaser.GameObjects.Image>();
  private reticleHitUntil = 0;
  private keys!: Record<'a' | 'd' | 'left' | 'right' | 'shift', Phaser.Input.Keyboard.Key>;
  private scroll = 0;
  private visualTime = 0;
  private accumulator = 0;
  private playedReveal = false;
  private lastVisualStage?: GameFrame['stage'];
  private outro: [number, number][] = [];
  private previousActorHp = new Map<number, number>();
  private previousLife = 100;
  private previousShooterLife = 100;
  private previousShooterHits = 0;
  private lastShot?: { x: number; y: number; muzzleX: number; muzzleY: number };

  constructor(
    key: string,
    private readonly area: Area,
  ) {
    super(key);
  }

  create(): void {
    this.app = this.registry.get('app') as GameApp;
    if (!this.app.state) return;
    this.frame = this.app.state.snapshot();
    this.scroll = 0;
    this.visualTime = 0;
    this.accumulator = 0;
    this.playedReveal = false;
    this.lastVisualStage = undefined;
    this.actors.clear();
    this.targets.clear();
    this.outro = [];
    this.previousActorHp.clear();
    this.previousLife = this.frame.life;
    this.previousShooterLife = this.frame.shooter.life;
    this.previousShooterHits = this.frame.shooter.hits;
    this.lastShot = undefined;
    this.normal = this.landscape('n');
    this.fracture = this.landscape('f');
    for (const layer of this.fracture) layer.setAlpha(0);
    if (this.area === 'apartment') {
      this.normalRoomBackdrop = this.add
        .graphics()
        .setDepth(-13)
        .fillStyle(APARTMENT_NORMAL_LAYOUT.ceilingColor)
        .fillRect(0, 0, WIDTH, APARTMENT_NORMAL_LAYOUT.y + 80)
        .fillStyle(APARTMENT_NORMAL_LAYOUT.floorColor)
        .fillRect(
          0,
          APARTMENT_NORMAL_LAYOUT.wallBottomY,
          WIDTH,
          HEIGHT - APARTMENT_NORMAL_LAYOUT.wallBottomY,
        );
      for (const layer of [...this.normal, ...this.fracture]) {
        layer
          .setPosition(0, APARTMENT_NORMAL_LAYOUT.y)
          .setScale(APARTMENT_NORMAL_LAYOUT.scaleX, APARTMENT_NORMAL_LAYOUT.scaleY);
      }
    }
    this.roomBackdrop = this.add
      .graphics()
      .setDepth(-10)
      .fillStyle(0x1d013a)
      .fillRect(0, 0, WIDTH, APARTMENT_PSYCHOSIS_LAYOUT.y + 4)
      .fillStyle(0x1c0053)
      .fillRect(0, APARTMENT_PSYCHOSIS_LAYOUT.y, WIDTH, HEIGHT - APARTMENT_PSYCHOSIS_LAYOUT.y)
      .fillStyle(0x0b0819)
      .fillRect(420, APARTMENT_PSYCHOSIS_LAYOUT.y + 20, 960, 230)
      .setVisible(false);
    this.psychosisRoom = this.add
      .image(APARTMENT_PSYCHOSIS_LAYOUT.x, APARTMENT_PSYCHOSIS_LAYOUT.y, 'apartment-psychosis')
      .setOrigin(0, 0)
      .setScale(APARTMENT_PSYCHOSIS_LAYOUT.scale)
      .setDepth(-8)
      .setVisible(false);
    this.effects = this.add.graphics().setDepth(34);
    this.player = new PlayerSprite(this);
    if (this.area === 'apartment') this.player.sprite.setScale(APARTMENT_NORMAL_LAYOUT.playerScale);
    this.pursuer = new PursuerEntity(this);
    this.interactions = new InteractableItems(this);
    this.bubbles = new DialogueBubbleRenderer(this);
    this.fx = new PostFXPipeline(this);
    this.feedback = new DamageFeedback(this);
    this.reticle = this.add.image(0, 0, 'reticle').setDepth(130).setScale(0.52).setVisible(false);
    this.pistol = this.add
      .image(WIDTH - 120, HEIGHT - 100, 'pistol')
      .setOrigin(0.2, 0.7)
      .setDepth(129)
      .setScale(1.5)
      .setVisible(false);
    this.cuy = this.add.image(1435, 721, 'cuy').setDepth(32).setScale(0.84).setVisible(false);
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error('Keyboard unavailable');
    this.keys = keyboard.addKeys({
      a: 'A',
      d: 'D',
      left: 'LEFT',
      right: 'RIGHT',
      shift: 'SHIFT',
    }) as typeof this.keys;
    keyboard.on('keydown', this.action);
    this.input.on('pointerdown', this.fire, this);
    this.input.mouse?.disableContextMenu();
    this.app.audio.playArea(this.area);
    const offFrame = this.app.events.on('frame', (frame) => {
      this.frame = frame;
    });
    const offSound = this.app.events.on('sound', (sound) => {
      this.animate(sound);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offFrame();
      offSound();
      keyboard.off('keydown', this.action);
      this.input.off('pointerdown', this.fire, this);
      this.input.setDefaultCursor('default');
      this.feedback.destroy();
    });
    if (this.frame.stage === 'street' && !this.app.settings.flashes)
      this.cameras.main.fadeIn(1100, 9, 12, 19);
  }

  private landscape(variant: string): Phaser.GameObjects.TileSprite[] {
    return [0, 1, 2, 3].map((i) =>
      this.add
        .tileSprite(0, 0, WIDTH, HEIGHT, this.area + '-' + variant + '-' + String(i))
        .setOrigin(0)
        .setDepth(i - 12),
    );
  }

  private readonly fire = (pointer: Phaser.Input.Pointer): void => {
    if (!pointer.leftButtonDown() || this.app.paused) return;
    if (this.frame.stage === 'shooter') {
      const aim = this.aimPistol(pointer.x, pointer.y);
      const hit = this.frame.shooter.targets.some(
        (target) =>
          Math.hypot(pointer.x - target.x, pointer.y - target.y) <= shooterHitRadius(target.ttl),
      );
      if (hit) this.reticleHitUntil = this.visualTime + 0.12;
      this.lastShot = { x: pointer.x, y: pointer.y, muzzleX: aim.x, muzzleY: aim.y };
      this.feedback.shot(aim.x, aim.y, pointer.x, pointer.y);
    }
    if (this.frame.stage === 'shooter' && this.outro.length < 48)
      this.outro.push([pointer.x, pointer.y]);
    this.app.command({
      type: 'attack',
      x: pointer.x + (this.frame.stage === 'shooter' ? 0 : this.scroll),
      y: pointer.y,
    });
  };

  private readonly action = (event: KeyboardEvent): void => {
    if (event.repeat || this.app.paused) return;
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.app.command({ type: 'lane', direction: -1 });
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.app.command({ type: 'lane', direction: 1 });
        break;
      case 'KeyE':
        if (this.frame.stage === 'reveal' && this.app.dialogue.active) this.app.dialogue.skipLine();
        else this.app.command({ type: 'interact' });
        break;
      case 'KeyQ':
        this.app.command({ type: 'calm' });
        break;
    }
  };

  private animate(sound: GameEvents['sound']): void {
    if (sound.startsWith('strike-'))
      this.player.animate(sound === 'strike-stone' ? 'throw_stone' : 'attack_melee');
    if (sound === 'collision') {
      this.player.animate('hurt');
      if (!this.app.settings.shake) this.cameras.main.shake(130, 0.0024);
    }
  }

  update(_time: number, delta: number): void {
    if (!this.app.state || this.app.paused) return;
    const dt = Math.min(0.1, delta / 1000);
    this.visualTime += dt;
    this.feedback.update(dt);
    const k = this.keys;
    const direction = (Number(k.d.isDown || k.right.isDown) -
      Number(k.a.isDown || k.left.isDown)) as Direction;
    this.accumulator += dt;
    const step = 1 / 60;
    while (this.accumulator >= step) {
      this.app.command({ type: 'step', seconds: step, direction, sprint: k.shift.isDown });
      this.accumulator -= step;
    }
    const next = this.app.frame(this.frame, this.sys.settings.key);
    if (!next) return;
    if (next !== this.sys.settings.key) {
      this.scene.start(next);
      return;
    }
    const fractured =
      this.frame.stage === 'shooter' ||
      (this.frame.stage !== 'reveal' && this.frame.reality.reality === 'fracture');
    const blend = this.fx.render(fractured, dt, this.app.settings.shake, this.app.settings.flashes);
    this.app.audio.tick(dt, this.frame.reality.value / 100, fractured);
    const fixed = this.frame.stage === 'shooter' || this.frame.stage === 'reveal';
    const offset = fixed
      ? 0
      : Math.max(
          0,
          Math.min(
            this.frame.stage === 'survivor' ? Infinity : this.frame.length - WIDTH,
            this.frame.player.x - 570,
          ),
        );
    this.scroll = offset;
    for (let i = 0; i < 4; i++) {
      const parallax = [0.04, 0.13, 0.58, 1][i];
      this.normal[i].setVisible(!fixed).tilePositionX = offset * parallax;
      this.fracture[i].setVisible(!fixed).setAlpha(blend).tilePositionX = offset * parallax;
    }
    this.normalRoomBackdrop?.setVisible(!fixed);
    this.roomBackdrop?.setVisible(fixed);
    this.psychosisRoom?.setVisible(fixed);
    if (this.lastVisualStage !== this.frame.stage) {
      this.input.setDefaultCursor(this.frame.stage === 'shooter' ? 'none' : 'default');
      this.lastVisualStage = this.frame.stage;
    }
    this.effects.clear();
    if (fixed) this.drawMinigame();
    else this.drawWorld(blend);
    const line = this.app.tickDialogue(dt);
    this.bubbles.update(
      line,
      fixed ? SHOOTER_DIALOGUE_POS.x : this.player.sprite.x,
      fixed ? SHOOTER_DIALOGUE_POS.y : this.player.sprite.y - 186,
    );
  }

  private drawWorld(fractureBlend: number): void {
    const frame = this.frame;
    this.syncWorldDamage(frame);
    this.player.update(frame.player, this.scroll, frame.hidden);
    this.pursuer.update(
      frame.pursuer,
      this.scroll,
      frame.reality.reality === 'fracture',
      this.visualTime,
      frame.player.x,
    );
    this.interactions.draw(frame, this.scroll, this.visualTime, fractureBlend);
    const active = new Set(frame.actors.map((actor) => actor.id));
    for (const [id, entity] of this.actors)
      if (!active.has(id)) {
        entity.destroy();
        this.actors.delete(id);
      }
    for (const actor of frame.actors) {
      let entity = this.actors.get(actor.id);
      if (!entity) {
        entity = new PedestrianEntity(this);
        this.actors.set(actor.id, entity);
      }
      entity.update(actor, this.scroll, frame.reality.reality === 'fracture', this.visualTime);
    }
    if (this.area === 'street' && !this.app.settings.flashes) {
      const g = this.effects;
      g.lineStyle(1, 0x9eabbf, 0.18);
      for (let i = 0; i < 91; i++) {
        const x = (i * 197.3 + WIDTH - ((this.visualTime * (45 + (i % 5) * 20)) % WIDTH)) % WIDTH;
        const y = (i * 163.7 + this.visualTime * (330 + (i % 4) * 56)) % HEIGHT;
        g.lineBetween(x, y, x - 12, y + 33);
      }
    }
  }

  private drawMinigame(): void {
    this.player.sprite.setVisible(false);
    this.syncShooterDamage();
    const active = new Set(this.frame.shooter.targets.map((target) => target.id));
    const shooting = this.frame.stage === 'shooter';
    for (const [id, target] of this.targets)
      if (!active.has(id) || !shooting) {
        target.destroy();
        this.targets.delete(id);
      }
    const pointer = this.input.activePointer;
    this.reticle
      .setTexture(this.reticleHitUntil > this.visualTime ? 'reticle-hit' : 'reticle')
      .setVisible(shooting)
      .setPosition(pointer.x, pointer.y);
    this.pistol.setVisible(shooting);
    if (shooting) this.aimPistol(pointer.x, pointer.y);
    const g = this.effects;
    if (shooting) {
      this.cuy.setVisible(false);
      for (const target of this.frame.shooter.targets) {
        let sprite = this.targets.get(target.id);
        if (!sprite) {
          sprite = this.add.image(target.x, target.y, 'characters', 'red-0').setDepth(70);
          this.targets.set(target.id, sprite);
        }
        sprite
          .setFrame('red-' + String(Math.floor(this.visualTime * 9) % 4))
          .setScale(1.8 - target.ttl * 0.25);
        g.lineStyle(4, 0xea859b, 0.9).strokeCircle(
          target.x,
          target.y,
          shooterHitRadius(target.ttl),
        );
        g.fillStyle(0xe38499).fillRect(target.x - 40, target.y + 106, target.ttl * 30, 4);
      }
      return;
    }
    if (!this.playedReveal) {
      this.playedReveal = true;
      if (!this.app.settings.flashes) this.cameras.main.fadeIn(550, 17, 15, 22);
    }
    for (const [x, y] of this.outro) {
      g.fillStyle(0x201924)
        .fillTriangle(x - 6, y - 4, x + 5, y - 9, x + 11, y + 6)
        .fillCircle(x, y, 9);
      g.lineStyle(2, 0xa08a84, 0.66)
        .lineBetween(x - 7, y - 6, x - 26, y - 21)
        .lineBetween(x + 4, y + 6, x + 25, y + 9);
    }
    this.cuy.setVisible(!this.psychosisRoom?.visible);
    g.fillStyle(0xb6ae93).fillRoundedRect(865, 760, 190, 86, 7);
    g.lineStyle(4, 0x6a625c)
      .lineBetween(889, 823, 934, 793)
      .lineBetween(934, 793, 985, 814)
      .lineBetween(985, 814, 1034, 785);
    g.fillStyle(0x954a64).fillCircle(1034, 785, 9).fillCircle(887, 824, 5);
    g.lineStyle(3, 0x693c55).lineBetween(1028, 785, 1040, 785).lineBetween(1034, 779, 1034, 790);
  }

  private syncWorldDamage(frame: GameFrame): void {
    const active = new Set<number>();
    for (const actor of frame.actors) {
      active.add(actor.id);
      const previous = this.previousActorHp.get(actor.id);
      if (previous !== undefined && actor.hp < previous) {
        const damage = previous - actor.hp;
        this.feedback.enemyDamage(actor.x - this.scroll, laneY(actor.lane), damage);
        this.actors.get(actor.id)?.hit(this.visualTime + 0.14);
      }
      this.previousActorHp.set(actor.id, actor.hp);
    }
    for (const id of this.previousActorHp.keys())
      if (!active.has(id)) this.previousActorHp.delete(id);

    if (frame.life < this.previousLife) {
      this.feedback.playerDamage(
        frame.player.x - this.scroll,
        laneY(frame.player.lane),
        this.previousLife - frame.life,
        this.app.settings.shake,
        this.app.settings.flashes,
      );
    }
    this.previousLife = frame.life;
  }

  private syncShooterDamage(): void {
    const shooter = this.frame.shooter;
    if (shooter.hits > this.previousShooterHits && this.lastShot) {
      this.feedback.enemyDamage(this.lastShot.x, this.lastShot.y, 100);
    }
    if (shooter.life < this.previousShooterLife) {
      this.feedback.playerDamage(
        WIDTH / 2,
        HEIGHT - 180,
        this.previousShooterLife - shooter.life,
        this.app.settings.shake,
        this.app.settings.flashes,
      );
    }
    this.previousShooterHits = shooter.hits;
    this.previousShooterLife = shooter.life;
  }

  private aimPistol(pointerX: number, pointerY: number): { x: number; y: number } {
    const angle = Phaser.Math.Angle.Between(this.pistol.x, this.pistol.y, pointerX, pointerY);
    const pointsLeft = Math.cos(angle) < 0;
    this.pistol.setRotation(angle).setFlipY(pointsLeft);
    const muzzleDistance = 148;
    return {
      x: this.pistol.x + Math.cos(angle) * muzzleDistance,
      y: this.pistol.y + Math.sin(angle) * muzzleDistance,
    };
  }
}

export class Level1Scene extends PlayScene {
  constructor() {
    super('Level1Scene', 'street');
  }
}
export class Level2Scene extends PlayScene {
  constructor() {
    super('Level2Scene', 'building');
  }
}
export class Level3Scene extends PlayScene {
  constructor() {
    super('Level3Scene', 'apartment');
  }
}
export class ShooterMinigameScene extends PlayScene {
  constructor() {
    super('ShooterMinigameScene', 'apartment');
  }
}
export class SurvivorScene extends PlayScene {
  constructor() {
    super('SurvivorScene', 'street');
  }
}
