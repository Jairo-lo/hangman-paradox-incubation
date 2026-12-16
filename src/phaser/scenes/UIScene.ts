import type { GameFrame } from '../../domain/state/GameState';
import type { Locale } from '../systems/i18n';

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function clock(seconds: number): string {
  const elapsed = Math.max(0, Math.floor(seconds));
  return (
    String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0')
  );
}

const CONTROLS_DURATION_SECONDS = 6;
const STAGE_BANNER_SECONDS = 4;
const NOTICE_DURATION_SECONDS = 6;

function clampMeter(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

export class UIScene {
  readonly root = element('aside', 'hud');
  private readonly left = element('div', 'hud-left');
  private readonly right = element('div', 'hud-right');
  private readonly controls = element('div', 'hud-controls');
  private readonly mission = element('div', 'mission');
  private readonly request = element('div', 'prompt');
  private readonly weaponHelp = element('div', 'weapon-help');
  private readonly status = element('div', 'stage-label');
  private fingerprint = '';
  private activeStage?: GameFrame['stage'];
  private stageShownAt = 0;
  private controlsStartedAt: number | null = null;
  private controlsStage?: GameFrame['stage'];
  private readonly announcedStages = new Set<GameFrame['stage']>();
  private readonly announcedNotices = new Set<GameFrame['stage']>();

  constructor() {
    this.root.setAttribute('aria-label', 'HUD');
    this.root.append(
      this.left,
      this.right,
      this.controls,
      this.mission,
      this.request,
      this.weaponHelp,
      this.status,
    );
    this.hide();
  }

  reset(): void {
    this.fingerprint = '';
    this.activeStage = undefined;
    this.stageShownAt = 0;
    this.controlsStartedAt = null;
    this.controlsStage = undefined;
    this.announcedStages.clear();
    this.announcedNotices.clear();
  }

  hide(): void {
    this.root.hidden = true;
  }

  render(frame: GameFrame, locale: Locale): void {
    if (this.activeStage !== frame.stage) {
      this.activeStage = frame.stage;
      this.stageShownAt = frame.elapsed;
    }
    if (this.controlsStartedAt === null) {
      this.controlsStartedAt = frame.elapsed;
      this.controlsStage = frame.stage;
    }
    const stageAge = Math.max(0, frame.elapsed - this.stageShownAt);
    const controlsAge = Math.max(0, frame.elapsed - this.controlsStartedAt);

    const showControls =
      frame.stage !== 'complete' &&
      frame.stage !== 'defeat' &&
      frame.stage === this.controlsStage &&
      controlsAge < CONTROLS_DURATION_SECONDS;

    const stageAlreadyFinished = this.announcedStages.has(frame.stage);
    const showStageBanner =
      frame.stage !== 'complete' &&
      frame.stage !== 'defeat' &&
      !stageAlreadyFinished &&
      stageAge < STAGE_BANNER_SECONDS;
    if (!showStageBanner && frame.stage !== 'complete' && frame.stage !== 'defeat')
      this.announcedStages.add(frame.stage);

    const hasTimedNotice = frame.stage === 'building' || frame.stage === 'apartment';
    const noticeAlreadyFinished = this.announcedNotices.has(frame.stage);
    const showTimedNotice =
      hasTimedNotice && !noticeAlreadyFinished && stageAge < NOTICE_DURATION_SECONDS;
    if (hasTimedNotice && !showTimedNotice) this.announcedNotices.add(frame.stage);

    const life = clampMeter(frame.life);
    const stamina = clampMeter(frame.player.stamina);
    const mind = clampMeter(frame.reality.value);
    const shooterLife = clampMeter(frame.shooter.life);
    const key = [
      locale.menu.story,
      locale.hud.life,
      frame.stage,
      frame.nearby,
      frame.hidden,
      showControls,
      showStageBanner,
      showTimedNotice,
      frame.inventory.weapon,
      frame.inventory.durability,
      frame.inventory.calmers,
      Math.round(life),
      Math.round(stamina),
      Math.round(mind),
      frame.victims,
      frame.points,
      frame.floor,
      frame.floors,
      frame.wave,
      Math.floor(frame.elapsed),
      frame.remaining === null ? '' : Math.ceil(frame.remaining),
      frame.reality.reality,
      Math.round(shooterLife),
      frame.shooter.hits,
      frame.shooter.wave,
      frame.stage === 'shooter' ? locale.hud.shooterAttack : locale.hud.attack,
    ].join('|');
    this.root.hidden = false;
    if (key === this.fingerprint) return;
    this.fingerprint = key;
    const { hud, stage, objective, marker, menu } = locale;
    const fractured =
      frame.stage === 'shooter' ||
      (frame.stage !== 'reveal' && frame.reality.reality === 'fracture');
    this.root.classList.toggle('fractured', fractured);
    const shooting = frame.stage === 'shooter';
    this.left.replaceChildren(
      this.meter(hud.life, shooting ? shooterLife : life, 'life'),
      ...(shooting
        ? []
        : [this.meter(hud.stamina, stamina, 'stamina'), this.meter(hud.mind, mind, 'mind')]),
    );
    const details = shooting
      ? [
          [hud.wave, frame.shooter.wave],
          [hud.hits, frame.shooter.hits],
        ]
      : [
          [
            hud.weapon,
            frame.inventory.weapon
              ? marker[frame.inventory.weapon] + ' ×' + String(frame.inventory.durability)
              : hud.none,
          ],
          [hud.calmers, frame.inventory.calmers],
        ];
    if (frame.stage === 'survivor') {
      details.unshift([hud.points, frame.points]);
      details.push([hud.wave, frame.wave]);
    }
    if (frame.stage === 'building')
      details.push([hud.floor, String(frame.floor + 1) + '/' + String(frame.floors)]);
    const metricTime = frame.remaining === null ? frame.elapsed : Math.ceil(frame.remaining);
    this.right.replaceChildren(
      element('strong', 'time', clock(metricTime)),
      ...details.map(([name, value]) => {
        const label = element('span', 'stat-line');
        label.append(element('span', '', String(name)), element('strong', '', String(value)));
        return label;
      }),
    );

    this.controls.hidden = !showControls;
    this.controls.textContent = showControls ? menu.controls : '';

    const noticeText = frame.hidden
      ? hud.hidden
      : showTimedNotice
        ? frame.stage === 'building'
          ? objective.building
          : objective.apartment
        : '';
    this.mission.hidden = !noticeText;
    this.mission.textContent = noticeText;

    this.request.textContent =
      frame.stage === 'reveal' ? '[E]' : frame.nearby ? '[E] ' + marker[frame.nearby] : '';

    const pickupKinds = new Set(['bottle', 'branch', 'stone', 'axe', 'calmer']);
    const nearbyPickup = frame.nearby !== null && pickupKinds.has(frame.nearby);
    const help = shooting
      ? hud.shooterAttack
      : nearbyPickup
        ? hud.pickup + ' ' + marker[frame.nearby as keyof typeof marker]
        : frame.inventory.weapon
          ? hud.attack + ' · ' + marker[frame.inventory.weapon]
          : '';
    this.weaponHelp.hidden = !help;
    this.weaponHelp.textContent = help;

    this.status.hidden = !showStageBanner;
    this.status.replaceChildren(
      ...(showStageBanner ? [element('strong', '', stage[frame.stage])] : []),
    );
  }

  private meter(name: string, value: number, cls: string): HTMLElement {
    const clamped = clampMeter(value);
    const rounded = Math.round(clamped);
    const row = element('div', 'meter-line');
    row.append(element('span', '', name), element('strong', '', String(rounded)));
    const bar = element('progress', cls);
    bar.max = 100;
    bar.value = clamped;
    bar.setAttribute('aria-label', name);
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', String(rounded));
    row.append(bar);
    return row;
  }
}
