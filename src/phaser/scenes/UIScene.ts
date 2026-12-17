import type { GameFrame } from '../../domain/state/GameState';
import balance from '../../domain/config/balance.json';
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

const STAGE_BANNER_SECONDS = 4;
const NOTICE_DURATION_SECONDS = 6;

function clampMeter(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

const controlsByStage = {
  world: [
    ['A / D · ← / →', 'move'],
    ['W / S · ↑ / ↓', 'lanes'],
    ['Shift', 'sprint'],
    ['E', 'interact'],
    ['Q', 'calm'],
    ['LMB', 'attack'],
    ['Esc', 'pause'],
  ],
  shooter: [
    ['mouse', 'aim'],
    ['LMB', 'shoot'],
    ['Esc', 'pause'],
  ],
  reveal: [
    ['E', 'dialogue'],
    ['Esc', 'pause'],
  ],
} as const;

function nearbyHint(frame: GameFrame, locale: Locale): string {
  const { hints } = locale.controls;
  if (frame.stage === 'shooter' || frame.stage === 'reveal') return '';
  if (frame.hidden) return hints.leaveHideout;

  const { player, pursuer } = frame;
  if (pursuer?.tracking && Math.abs(pursuer.x - player.x) <= 400) {
    return frame.stage === 'building' ? hints.pursuedBuilding : hints.pursued;
  }

  const weaponRange = frame.inventory.weapon ? balance.weapons[frame.inventory.weapon].range : 0;
  let closest: GameFrame['actors'][number] | undefined;
  let distance = Infinity;
  for (const actor of frame.actors) {
    const gap = Math.abs(actor.x - player.x);
    const inReach = actor.kind === 'imagined' && gap <= weaponRange;
    if (actor.hp <= 0 || actor.lane !== player.lane || (!inReach && gap > 280) || gap >= distance)
      continue;
    closest = actor;
    distance = gap;
  }
  if (!closest) return '';
  if (frame.reality.reality !== 'fracture') return hints.pedestrian;
  if (closest.kind === 'civilian') return hints.civilian;
  return weaponRange > 0 && distance <= weaponRange && distance > 0 ? hints.attack : hints.evade;
}

export class UIScene {
  readonly root = element('aside', 'hud');
  private readonly left = element('div', 'hud-left');
  private readonly right = element('div', 'hud-right');
  private readonly controls = element('section', 'hud-controls');
  private readonly rightGroup = element('div', 'hud-right-group');
  private readonly mission = element('div', 'mission');
  private readonly request = element('div', 'prompt');
  private readonly weaponHelp = element('div', 'weapon-help');
  private readonly status = element('div', 'stage-label');
  private readonly feedback = element('div', 'feedback');
  private fingerprint = '';
  private controlsLocale?: Locale;
  private controlsMode?: keyof typeof controlsByStage;

  private activeStage?: GameFrame['stage'];
  private stageShownAt = 0;
  private readonly announcedStages = new Set<GameFrame['stage']>();
  private readonly announcedNotices = new Set<GameFrame['stage']>();

  constructor() {
    this.root.setAttribute('aria-label', 'HUD');
    this.feedback.setAttribute('role', 'status');
    this.feedback.setAttribute('aria-live', 'polite');
    this.rightGroup.append(this.right, this.controls);
    this.root.append(
      this.left,
      this.rightGroup,
      this.mission,
      this.request,
      this.weaponHelp,
      this.status,
      this.feedback,
    );
    this.hide();
  }

  reset(): void {
    this.fingerprint = '';
    this.activeStage = undefined;
    this.stageShownAt = 0;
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
    const stageAge = Math.max(0, frame.elapsed - this.stageShownAt);
    const showControls = frame.stage !== 'complete' && frame.stage !== 'defeat';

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
    const hint = nearbyHint(frame, locale);
    const { hud, stage, objective, marker } = locale;
    this.renderControls(frame, locale);
    const key = [
      locale.menu.story,
      locale.hud.life,
      frame.stage,
      frame.nearby,
      frame.notice,
      frame.tutorialBlocked,
      hint,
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
      hud.pickup,
      hud.attack,
      frame.stage === 'shooter' ? locale.hud.shooterAttack : locale.hud.attack,
    ].join('|');
    this.root.hidden = false;
    if (key === this.fingerprint) return;
    this.fingerprint = key;
    const notice = frame.notice
      ? hud.medicineLimit.replaceAll('{max}', String(balance.campaign.maxCalmers))
      : frame.tutorialBlocked
        ? hud.tutorialBoundary
        : '';
    const message = notice || hint;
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
    const noticeText = frame.hidden
      ? hud.hidden
      : showTimedNotice
        ? frame.stage === 'building'
          ? objective.building
          : objective.apartment
        : '';
    this.mission.hidden = !noticeText;
    this.mission.textContent = noticeText;
    const interaction =
      frame.stage === 'reveal' ? '[E]' : frame.nearby ? '[E] ' + marker[frame.nearby] : '';
codex/cambios-definitivos-juego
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

    const isTransition = frame.nearby === 'stairs' || frame.nearby === 'exit';
 develop
    const showInteraction =
      interaction &&
      (isTransition || !message || (!notice && hint === locale.controls.hints.pedestrian));
    const feedback = showInteraction ? '' : message;
    if (this.feedback.textContent !== feedback) this.feedback.textContent = feedback;
    this.request.textContent = showInteraction ? interaction : '';
    this.status.hidden = !showStageBanner;
    this.status.replaceChildren(
      ...(showStageBanner ? [element('strong', '', stage[frame.stage])] : []),
    );
  }

  private renderControls(frame: GameFrame, locale: Locale): void {
    const mode = frame.stage === 'shooter' || frame.stage === 'reveal' ? frame.stage : 'world';
    if (this.controlsLocale === locale && this.controlsMode === mode) return;
    this.controlsLocale = locale;
    this.controlsMode = mode;
    const { title, keys, actions } = locale.controls;
    this.controls.setAttribute('aria-label', title);
    const list = element('ul');
    for (const [key, action] of controlsByStage[mode]) {
      const row = element('li');
      const label = key === 'LMB' ? keys.click : key === 'mouse' ? keys.mouse : key;
      row.append(element('kbd', '', label), element('span', '', actions[action]));
      list.append(row);
    }
    this.controls.replaceChildren(element('strong', 'controls-title', title), list);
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
