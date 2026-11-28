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

export class UIScene {
  readonly root = element('aside', 'hud');
  private readonly left = element('div', 'hud-left');
  private readonly right = element('div', 'hud-right');
  private readonly mission = element('div', 'mission');
  private readonly request = element('div', 'prompt');
  private readonly status = element('div', 'stage-label');
  private fingerprint = '';

  constructor() {
    this.root.setAttribute('aria-label', 'HUD');
    this.root.append(this.left, this.right, this.mission, this.request, this.status);
    this.hide();
  }

  hide(): void {
    this.root.hidden = true;
  }

  render(frame: GameFrame, locale: Locale): void {
    const key = [
      locale.menu.story,
      frame.stage,
      frame.tutorial,
      frame.nearby,
      frame.hidden,
      frame.inventory.weapon,
      frame.inventory.durability,
      frame.inventory.calmers,
      Math.round(frame.life),
      Math.round(frame.player.stamina),
      Math.round(frame.reality.value),
      frame.victims,
      frame.points,
      frame.floor,
      frame.wave,
      Math.floor(frame.elapsed),
      frame.remaining === null ? '' : Math.ceil(frame.remaining),
      frame.reality.reality,
      frame.shooter.life,
      frame.shooter.hits,
      frame.shooter.wave,
    ].join('|');
    this.root.hidden = false;
    if (key === this.fingerprint) return;
    this.fingerprint = key;
    const { hud, stage, objective, marker } = locale;
    const fractured =
      frame.stage === 'shooter' ||
      (frame.stage !== 'reveal' && frame.reality.reality === 'fracture');
    this.root.classList.toggle('fractured', fractured);
    const shooting = frame.stage === 'shooter';
    this.left.replaceChildren(
      this.meter(hud.life, shooting ? frame.shooter.life : frame.life, 'life'),
      ...(shooting
        ? []
        : [
            this.meter(hud.stamina, frame.player.stamina, 'stamina'),
            this.meter(hud.mind, frame.reality.value, 'mind'),
          ]),
    );
    const details = shooting
      ? [
          [hud.wave, frame.shooter.wave],
          [hud.hits, frame.shooter.hits],
        ]
      : [
          [hud.points, frame.points],
          [hud.victims, frame.victims],
          [
            hud.weapon,
            frame.inventory.weapon
              ? marker[frame.inventory.weapon] + ' ×' + String(frame.inventory.durability)
              : hud.none,
          ],
          [hud.calmers, frame.inventory.calmers],
        ];
    if (frame.stage === 'survivor') details.push([hud.wave, frame.wave]);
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
    const task =
      frame.stage === 'street' && frame.tutorial !== 'done'
        ? objective[frame.tutorial]
        : frame.stage === 'complete' || frame.stage === 'defeat'
          ? ''
          : objective[frame.stage];
    this.mission.textContent = frame.hidden ? hud.hidden : task;
    this.request.textContent =
      frame.stage === 'reveal' ? '[E]' : frame.nearby ? '[E] ' + marker[frame.nearby] : '';
    this.status.replaceChildren(
      element('strong', '', stage[frame.stage]),
      element('span', '', fractured ? hud.fracture : hud.normal),
    );
  }

  private meter(name: string, value: number, cls: string): HTMLElement {
    const row = element('div', 'meter-line');
    row.append(element('span', '', name), element('strong', '', String(Math.round(value))));
    const bar = element('progress', cls);
    bar.max = 100;
    bar.value = value;
    bar.setAttribute('aria-label', name);
    row.append(bar);
    return row;
  }
}
