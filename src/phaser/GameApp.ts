import type Phaser from 'phaser';
import { TypedEventBus } from '../domain/events/TypedEventBus';
import type { Mode, Stage } from '../domain/progression/LevelFlow';
import { GameState } from '../domain/state/GameState';
import type {
  CampaignSave,
  Command,
  GameEvents,
  GameFrame,
  PlayResult,
} from '../domain/state/GameState';
import type { World } from '../domain/state/World';
import { leaderboard, reportPlaytest, saveScore } from '../services/TelemetryClient';
import { UIScene, clock, element } from './scenes/UIScene';
import {
  AccessibilityController,
  languageNames,
  loadCheckpoint,
  saveCheckpoint,
} from './systems/AccessibilityController';
import type { Settings } from './systems/AccessibilityController';
import { AudioMixerController } from './systems/AudioMixerController';
import { DialogueTrack } from './systems/DialogueBubbleRenderer';
import { locales } from './systems/i18n';
import type { Language } from './systems/i18n';

export const stageScenes: Record<Stage, string> = {
  street: 'Level1Scene',
  building: 'Level2Scene',
  apartment: 'Level3Scene',
  shooter: 'ShooterMinigameScene',
  reveal: 'ShooterMinigameScene',
  survivor: 'SurvivorScene',
  complete: '',
  defeat: '',
};

export class GameApp {
  readonly options = new AccessibilityController();
  readonly dialogue = new DialogueTrack();
  readonly audio = new AudioMixerController();
  readonly events = new TypedEventBus<GameEvents>();
  world!: World;
  state?: GameState;
  paused = false;
  private game!: Phaser.Game;
  private mode: Mode = 'story';
  private initialCheckpoint: CampaignSave | null = null;
  private retryCheckpoint: CampaignSave | null = null;
  private readonly overlay = element('div', ' overlay');
  private readonly hud = new UIScene();
  private readonly view: HTMLElement;
  private result?: PlayResult;
  private scoreId?: string;
  private scoreSaved = false;
  private ephemeralScreen = false;

  constructor(view: HTMLElement) {
    this.view = view;
    this.view.append(this.hud.root, this.overlay);
    this.overlay.className = 'overlay';
    this.overlay.append(element('p', 'loading', 'Hangman Paradox'));
    document.documentElement.lang = this.settings.language;
    this.events.on('cue', (cue) => {
      this.dialogue.add(cue, this.locale);
    });
    this.events.on('sound', (sound) => {
      this.audio.sound(sound);
    });
    this.events.on('checkpoint', (save) => {
      this.retryCheckpoint = save;
      saveCheckpoint(save);
    });
    this.events.on('result', (result) => {
      this.result = result;
      if (this.options.current.telemetry) void reportPlaytest(result).catch(() => undefined);
    });
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.repeat || !this.state) return;
      const stage = this.state.snapshot().stage;
      if (stage === 'complete' || stage === 'defeat') return;
      event.preventDefault();
      if (this.ephemeralScreen) this.pause();
      else if (this.paused) this.unpause();
      else this.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state && !this.paused) {
        const stage = this.state.snapshot().stage;
        if (stage !== 'complete' && stage !== 'defeat') this.pause();
      }
    });
  }

  bind(game: Phaser.Game): void {
    this.game = game;
  }

  get locale() {
    return locales[this.options.current.language];
  }

  get settings() {
    return this.options.current;
  }

  private replace(layout: string, ...contents: HTMLElement[]): void {
    this.overlay.hidden = false;
    this.overlay.className = 'overlay ' + layout;
    this.overlay.replaceChildren(...contents);
  }

  private button(text: string, callback: () => void, className = ''): HTMLButtonElement {
    const button = element('button', className, text);
    button.type = 'button';
    button.addEventListener('click', () => {
      this.audio.unlock();
      callback();
    });
    return button;
  }

  private panel(label: string): HTMLElement {
    const panel = element('section', 'panel');
    const heading = element('h2', 'panel-title', label);
    heading.tabIndex = -1;
    panel.append(heading);
    requestAnimationFrame(() => {
      if (heading.isConnected) heading.focus({ preventScroll: true });
    });
    return panel;
  }

  loadingFailed(): void {
    this.overlay.replaceChildren(
      element('p', 'loading', 'Hangman Paradox · Error de carga / Loading error'),
    );
  }

  showMenu(): void {
    this.state?.dispose();
    this.state = undefined;
    this.paused = false;
    this.ephemeralScreen = false;
    this.hud.hide();
    this.audio.apply(this.settings, false);
    this.audio.playArea();
    const locale = this.locale;
    const page = element('section', 'hero');
    const actions = element('div', 'hero-actions');
    const meta = element('p', 'eyebrow', locale.menu.intro);
    const heading = element('h1', 'hero-title', locale.menu.title);
    const choices = element('div', 'choices');
    const story = this.button(
      locale.menu.story,
      () => {
        this.start('story');
      },
      'choice primary',
    );
    story.append(element('small', '', locale.menu.storyDetail));
    const survivor = this.button(
      locale.menu.survivor,
      () => {
        this.start('survivor');
      },
      'choice',
    );
    survivor.append(element('small', '', locale.menu.survivorDetail));
    choices.append(story, survivor);
    const checkpoint = loadCheckpoint();
    if (checkpoint)
      choices.append(
        this.button(
          locale.menu.resume,
          () => {
            this.start('story', checkpoint);
          },
          'choice compact',
        ),
      );
    const nav = element('nav', 'hero-nav');
    nav.append(
      this.button(locale.menu.rank, () => {
        void this.ranking();
      }),
      this.button(locale.menu.credits, () => {
        this.credits();
      }),
      this.button(locale.menu.settings, () => {
        this.showSettings(false);
      }),
      this.button(locale.menu.quit, () => {
        this.quit();
      }),
      this.button(
        this.settings.language === 'en' ? 'ES' : 'EN',
        () => {
          this.change('language', this.settings.language === 'en' ? 'es' : 'en');
          this.showMenu();
        },
        'language',
      ),
    );
    actions.append(meta, heading, choices, nav);
    page.append(
      actions,
      element('p', 'content-note', locale.menu.content + ' ' + locale.menu.desktop),
    );
    this.replace('cover', page);
  }

  private start(mode: Mode, checkpoint?: CampaignSave): void {
    if (mode === 'story' && !checkpoint) saveCheckpoint(null);
    this.initialCheckpoint = checkpoint ?? null;
    this.openRun(mode, checkpoint);
  }

  private openRun(mode: Mode, checkpoint?: CampaignSave): void {
    const previous = this.state
      ? stageScenes[this.state.snapshot().stage] || this.lastScene
      : 'MainMenuScene';
    this.state?.dispose();
    this.result = undefined;
    this.scoreId = undefined;
    this.scoreSaved = false;
    this.retryCheckpoint = checkpoint ?? null;
    this.paused = false;
    this.mode = mode;
    this.dialogue.reset();
    this.state = new GameState(this.events, this.world, mode, checkpoint);
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
    this.audio.apply(this.settings, false);
    this.game.scene.stop(previous);
    const next = stageScenes[this.state.snapshot().stage];
    this.game.scene.start(next);
  }

  private lastScene = 'Level1Scene';

  frame(frame: GameFrame, current: string): string {
    this.lastScene = current;
    if (frame.stage === 'complete' || frame.stage === 'defeat') {
      if (!this.paused) this.finish(frame);
      return '';
    }
    this.hud.render(frame, this.locale);
    return stageScenes[frame.stage];
  }

  command(command: Command): void {
    if (!this.paused) this.events.emit('command', command);
  }

  tickDialogue(seconds: number): string {
    const { language } = this.settings;
    return this.dialogue.tick(seconds, this.locale, (key) => {
      this.audio.voice(language, key);
    });
  }

  private toMenu(): void {
    this.state?.dispose();
    this.state = undefined;
    this.game.scene.stop(this.lastScene);
    this.game.scene.start('MainMenuScene');
  }

  private pause(): void {
    this.paused = true;
    this.ephemeralScreen = false;
    this.audio.apply(this.settings, true);
    const { menu } = this.locale;
    const panel = this.panel(menu.pause);
    panel.append(
      element('p', 'controls', menu.controls),
      this.button(
        menu.resumeGame,
        () => {
          this.unpause();
        },
        'primary',
      ),
      this.button(menu.settings, () => {
        this.showSettings(true);
      }),
      this.button(menu.menu, () => {
        this.toMenu();
      }),
    );
    this.replace('modal', panel);
  }

  private unpause(): void {
    this.paused = false;
    this.ephemeralScreen = false;
    this.audio.apply(this.settings, false);
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
    this.view.blur();
  }

  private change<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.options.update(key, value);
    document.documentElement.lang = this.settings.language;
    this.audio.apply(this.settings, this.paused);
    if (key === 'language' && this.state) {
      const current = this.state.snapshot();
      if (current.stage !== 'complete' && current.stage !== 'defeat')
        this.hud.render(current, this.locale);
    }
  }

  private showSettings(inGame: boolean): void {
    this.ephemeralScreen = inGame;
    const locale = this.locale;
    const panel = this.panel(locale.menu.settings);
    const select = element('select');
    for (const language of ['es', 'en'] as const) {
      const option = element('option', '', languageNames[language]);
      option.value = language;
      select.append(option);
    }
    select.value = this.settings.language;
    select.addEventListener('change', () => {
      this.change('language', select.value as Language);
      this.showSettings(inGame);
    });
    const language = element('label', 'setting', locale.settings.language);
    language.append(select);
    panel.append(language);
    for (const key of ['shake', 'flashes', 'mute', 'telemetry'] as const) {
      const input = element('input');
      input.type = 'checkbox';
      input.checked = this.settings[key];
      input.addEventListener('change', () => {
        this.change(key, input.checked);
      });
      const label = element('label', 'setting', locale.settings[key]);
      label.append(input);
      panel.append(label);
    }
    const volume = element('input');
    volume.type = 'range';
    volume.min = '0';
    volume.max = '100';
    volume.value = String(Math.round(this.settings.volume * 100));
    volume.addEventListener('input', () => {
      this.change('volume', Number(volume.value) / 100);
    });
    const volumeLabel = element('label', 'setting', locale.settings.volume);
    volumeLabel.append(volume);
    panel.append(
      volumeLabel,
      this.button(locale.menu.back, () => {
        if (inGame) this.pause();
        else this.showMenu();
      }),
    );
    this.replace(inGame ? 'modal' : 'cover modal', panel);
  }

  private credits(): void {
    const { menu, credits } = this.locale;
    const panel = this.panel(menu.credits);
    const roles = element('dl', 'credits');
    for (const [label, names] of [
      [credits.technical, 'Jairo · Janine · María · Britt · Leonardo'],
      [credits.art, 'Mely'],
      [credits.audio, 'Angel · Amaru'],
      [credits.script, 'Daniel · Paula · David · Marco'],
    ])
      roles.append(element('dt', '', label), element('dd', '', names));
    panel.append(
      roles,
      this.button(menu.back, () => {
        this.showMenu();
      }),
    );
    this.replace('cover modal', panel);
  }

  private quit(): void {
    const { menu } = this.locale;
    const panel = this.panel(menu.closed);
    panel.append(
      this.button(menu.return, () => {
        this.showMenu();
      }),
    );
    this.replace('terminal modal', panel);
  }

  private async ranking(fromResult = false): Promise<void> {
    const { menu, ranking, hud } = this.locale;
    const panel = this.panel(menu.rank);
    const table = element('div', 'rankings', ranking.loading);
    panel.append(
      table,
      this.button(menu.back, () => {
        const frame = this.state?.snapshot();
        if (fromResult && frame) this.finish(frame);
        else this.showMenu();
      }),
    );
    this.replace(fromResult ? 'modal' : 'cover modal', panel);
    try {
      const scores = await leaderboard();
      if (scores.length === 0) {
        table.textContent = ranking.empty;
        return;
      }
      const rows = element('table');
      const headings = element('tr');
      for (const title of [ranking.nickname, hud.points, hud.time, hud.victims, hud.wave])
        headings.append(element('th', '', title));
      const head = element('thead');
      head.append(headings);
      rows.append(head);
      const body = element('tbody');
      for (const item of scores) {
        const tr = element('tr');
        for (const value of [item.name, item.score, clock(item.seconds), item.victims, item.wave])
          tr.append(element('td', '', String(value)));
        body.append(tr);
      }
      rows.append(body);
      table.replaceChildren(rows);
    } catch {
      table.textContent = ranking.error;
    }
  }

  private finish(frame: GameFrame): void {
    this.paused = true;
    this.audio.apply(this.settings, true);
    this.hud.hide();
    const locale = this.locale;
    if (frame.stage === 'complete') saveCheckpoint(null);
    const title = frame.stage === 'complete' ? locale.stage.complete : locale.stage.defeat;
    const panel = this.panel(title);
    if (frame.outcome) panel.append(element('p', 'result-reason', locale.result[frame.outcome]));
    const stats = element('div', 'run-stats');
    for (const [label, value] of [
      [locale.hud.points, frame.points],
      [locale.hud.victims, frame.victims],
      [locale.hud.time, clock(frame.elapsed)],
    ]) {
      const entry = element('div');
      entry.append(element('strong', '', String(value)), element('small', '', String(label)));
      stats.append(entry);
    }
    panel.append(stats);
    if (this.mode === 'survivor' && this.result) {
      panel.append(
        this.scoreForm(this.result),
        this.button(locale.menu.rank, () => {
          void this.ranking(true);
        }),
      );
    }
    panel.append(
      this.button(
        locale.menu.restart,
        () => {
          this.openRun(
            this.mode,
            (frame.stage === 'defeat' ? this.retryCheckpoint : this.initialCheckpoint) ?? undefined,
          );
        },
        'primary',
      ),
      this.button(locale.menu.menu, () => {
        this.toMenu();
      }),
    );
    this.replace('modal', panel);
  }

  private scoreForm(result: PlayResult): HTMLElement {
    const { ranking } = this.locale;
    const form = element('form', 'score-form');
    const input = element('input');
    input.name = 'nickname';
    input.required = true;
    input.minLength = 2;
    input.maxLength = 24;
    input.setAttribute('autocomplete', 'nickname');
    const label = element('label', '', ranking.nickname);
    label.append(input);
    const status = element('p', 'status');
    status.setAttribute('aria-live', 'polite');
    const submit = element('button', '', ranking.submit);
    submit.type = 'submit';
    if (this.scoreSaved) {
      submit.disabled = true;
      status.textContent = ranking.saved;
    }
    form.append(label, submit, status);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (this.scoreSaved) return;
      const name = input.value.trim();
      if (!/^[\p{L}\p{N} _-]{2,24}$/u.test(name)) {
        status.textContent = ranking.requirements;
        return;
      }
      this.scoreId ??= crypto.randomUUID();
      submit.disabled = true;
      status.textContent = ranking.loading;
      void saveScore(this.scoreId, name, result)
        .then(() => {
          if (this.result === result) this.scoreSaved = true;
          status.textContent = ranking.saved;
        })
        .catch(() => {
          submit.disabled = false;
          status.textContent = ranking.error;
        });
    });
    return form;
  }
}
