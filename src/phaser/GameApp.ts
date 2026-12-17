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
import { cinematicSource } from './systems/CinematicAssets';
import type { Cinematic } from './systems/CinematicAssets';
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

const cinematicSkipLabels = {
  intro: { es: 'Saltar intro', en: 'Skip intro' },
  story: { es: 'Saltar historia', en: 'Skip story' },
  survivor: { es: 'Saltar Survivor', en: 'Skip Survivor' },
  credits: { es: 'Saltar créditos', en: 'Skip credits' },
  outro: { es: 'Saltar final', en: 'Skip ending' },
  'gameover-police': { es: 'Saltar derrota', en: 'Skip game over' },
  'gameover-fracture': { es: 'Saltar derrota', en: 'Skip game over' },
};

export class GameApp {
  readonly options = new AccessibilityController();
  readonly dialogue = new DialogueTrack();
  readonly audio = new AudioMixerController();
  readonly events = new TypedEventBus<GameEvents>();
  world!: World;
  state?: GameState;
  paused = false;
  private game?: Phaser.Game;
  private mode: Mode = 'story';
  private initialCheckpoint: CampaignSave | null = null;
  private retryCheckpoint: CampaignSave | null = null;
  private readonly overlay = element('div', 'overlay');
  private readonly loadingScreen = element('section', 'startup-screen');
  private readonly loadingProgress = element('progress');
  private readonly loadingMessage = element('p', 'startup-message');
  private startupAction?: () => void;
  private readonly hud = new UIScene();
  private readonly view: HTMLElement;
  private readonly offSettings: () => void;
  private result?: PlayResult;
  private scoreId?: string;
  private scoreSaved = false;
  private dismissOverlay?: () => void;
  private viewedIntro = false;
  private viewedResult = false;
  private attemptedOutro = false;
  private closeCinematic?: () => void;

  private readonly startFromLoading = (): void => {
    const start = this.startupAction;
    if (!start) return;
    this.startupAction = undefined;
    this.audio.unlock();
    start();
  };

  private readonly syncFullscreen = (): void => {
    const control = this.overlay.querySelector<HTMLInputElement>('[data-action="fullscreen"]');
    if (control) control.checked = !!document.fullscreenElement;
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.startupAction) {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)
      )
        return;
      event.preventDefault();
      this.startFromLoading();
      return;
    }
    if (event.key === 'Tab' && !this.overlay.hidden) {
      const focusable = this.focusableElements();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !this.overlay.contains(active)) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (active === last || !this.overlay.contains(active)) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
      return;
    }
    if (event.key !== 'Escape' || event.repeat || document.fullscreenElement) return;
    if (this.dismissOverlay) {
      event.preventDefault();
      this.dismissOverlay();
      return;
    }
    if (!this.state) return;
    const stage = this.state.snapshot().stage;
    if (stage === 'complete' || stage === 'defeat') return;
    event.preventDefault();
    if (this.paused) this.unpause();
    else this.pause();
  };

  private readonly onUserGesture = (): void => {
    this.audio.unlock();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden && this.state && !this.paused) {
      const stage = this.state.snapshot().stage;
      if (stage !== 'complete' && stage !== 'defeat') this.pause();
    }
  };

  constructor(view: HTMLElement) {
    this.view = view;
    this.view.append(this.hud.root, this.overlay);
    const spanish = this.settings.language === 'es';
    this.loadingScreen.setAttribute('aria-labelledby', 'startup-title');
    this.loadingScreen.setAttribute('aria-describedby', 'startup-message');
    const title = element('h1', 'hero-title', this.locale.menu.title);
    title.id = 'startup-title';
    this.loadingMessage.id = 'startup-message';
    this.loadingMessage.setAttribute('role', 'status');
    this.loadingMessage.textContent = spanish ? 'Cargando…' : 'Loading…';
    this.loadingProgress.max = 1;
    this.loadingProgress.value = 0;
    this.loadingProgress.setAttribute('aria-label', this.loadingMessage.textContent);
    this.loadingScreen.append(title, this.loadingProgress, this.loadingMessage);
    this.loadingScreen.addEventListener('click', this.startFromLoading);
    this.replace('cover startup', [this.loadingScreen]);
    this.syncAccessibility();
    this.offSettings = this.options.subscribe(() => {
      this.syncAccessibility();
    });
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
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keydown', this.onUserGesture, { passive: true });
    window.addEventListener('pointerdown', this.onUserGesture, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('fullscreenchange', this.syncFullscreen);
  }

  dispose(): void {
    this.closeCinematic?.();
    this.state?.dispose();
    this.state = undefined;
    this.audio.playArea();
    this.offSettings();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keydown', this.onUserGesture);
    window.removeEventListener('pointerdown', this.onUserGesture);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('fullscreenchange', this.syncFullscreen);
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

  private syncAccessibility(): void {
    document.documentElement.lang = this.settings.language;
    document.documentElement.dataset.reduceShake = String(this.settings.shake);
    document.documentElement.dataset.reduceFlashes = String(this.settings.flashes);
  }

  private focusableElements(): HTMLElement[] {
    return Array.from(
      this.overlay.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
  }

  private restoreGameFocus(): void {
    if (document.activeElement instanceof HTMLElement && this.view.contains(document.activeElement))
      document.activeElement.blur();
    const canvas = this.game?.canvas;
    if (canvas) {
      if (canvas.tabIndex < 0) canvas.tabIndex = -1;
      canvas.focus({ preventScroll: true });
    }
  }

  private replace(
    layout: string,
    contents: HTMLElement[],
    focusTarget: HTMLElement | null = null,
  ): void {
    this.overlay.hidden = false;
    this.overlay.className = 'overlay ' + layout;
    this.overlay.replaceChildren(...contents);
    const target = focusTarget ?? this.focusableElements().at(0);
    if (target?.isConnected) target.focus({ preventScroll: true });
  }

  private button(
    text: string,
    callback: () => void,
    className = '',
    action?: string,
  ): HTMLButtonElement {
    const button = element('button', className, text);
    button.type = 'button';
    if (action) button.dataset.action = action;
    const menuSound = () => {
      if (!button.disabled && !this.overlay.classList.contains('cinematic'))
        this.audio.menuNavigate(this.settings);
    };
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') menuSound();
    });
    button.addEventListener('focus', (event) => {
      if (event.relatedTarget && button.matches(':focus-visible')) menuSound();
    });
    button.addEventListener('click', () => {
      this.audio.unlock();
      callback();
    });
    return button;
  }

  private panel(label: string): HTMLElement {
    const panel = element('section', 'panel');
    const heading = element('h2', 'panel-title', label);
    heading.id = 'panel-title';
    heading.tabIndex = -1;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', heading.id);
    panel.append(heading);
    return panel;
  }

  loadingProgressChanged(progress: number): void {
    this.loadingProgress.value = progress;
  }

  readyToStart(start?: () => void): void {
    this.loadingProgressChanged(1);
    this.loadingMessage.textContent =
      this.settings.language === 'es'
        ? 'Pulsa cualquier tecla o haz clic para iniciar'
        : 'Press any key or click to start';
    this.startupAction =
      start ??
      (() => {
        this.showMenu();
      });
    this.loadingScreen.classList.add('startup-ready');
    this.loadingScreen.tabIndex = -1;
    this.replace('cover startup', [this.loadingScreen], this.loadingScreen);
  }

  loadingFailed(): void {
    this.startupAction = undefined;
    this.dismissOverlay = undefined;
    this.overlay.replaceChildren(
      element('p', 'loading', 'Hangman Paradox · Error de carga / Loading error'),
    );
  }

  showMenu(focusAction?: string): void {
    this.state?.dispose();
    this.state = undefined;
    this.paused = false;
    this.dismissOverlay = undefined;
    this.hud.hide();
    this.audio.apply(this.settings, false);
    const locale = this.locale;
    if (!this.viewedIntro) {
      this.viewedIntro = true;
      this.audio.playArea();
      if (
        this.playCinematic('intro', locale.menu.title, () => {
          this.showMenu(focusAction);
        })
      )
        return;
    }
    this.audio.playArea('menu');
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
      'story',
    );
    story.append(element('small', '', locale.menu.storyDetail));
    const survivor = this.button(
      locale.menu.survivor,
      () => {
        this.start('survivor');
      },
      'choice',
      'survivor',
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
          'resume',
        ),
      );
    const nav = element('nav', 'hero-nav');
    const rank = this.button(
      locale.menu.rank,
      () => {
        void this.ranking();
      },
      '',
      'rank',
    );
    const credits = this.button(
      locale.menu.credits,
      () => {
        this.credits();
      },
      '',
      'credits',
    );
    const settings = this.button(
      locale.menu.settings,
      () => {
        this.showSettings(false);
      },
      '',
      'settings',
    );
    const quit = this.button(
      locale.menu.quit,
      () => {
        this.quit();
      },
      '',
      'quit',
    );
    const language = this.button(
      this.settings.language === 'en' ? 'ES' : 'EN',
      () => {
        this.change('language', this.settings.language === 'en' ? 'es' : 'en');
        this.showMenu('language');
      },
      'language',
      'language',
    );
    nav.append(rank, credits, settings, quit, language);
    actions.append(meta, heading, choices, nav);
    page.append(
      actions,
      element('p', 'content-note', locale.menu.content + ' ' + locale.menu.desktop),
    );
    const focusTarget = focusAction
      ? page.querySelector<HTMLElement>('[data-action="' + focusAction + '"]')
      : story;
    this.replace('cover', [page], focusTarget ?? story);
  }

  private start(mode: Mode, checkpoint?: CampaignSave): void {
    if (
      !checkpoint &&
      this.playCinematic(
        'start',
        this.locale.menu[mode],
        () => {
          this.startRun(mode);
        },
        undefined,
        mode,
      )
    )
      return;
    this.startRun(mode, checkpoint);
  }

  private startRun(mode: Mode, checkpoint?: CampaignSave): void {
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
    this.viewedResult = false;
    this.attemptedOutro = false;
    this.retryCheckpoint = checkpoint ?? null;
    this.paused = false;
    this.dismissOverlay = undefined;
    this.mode = mode;
    this.dialogue.reset();
    this.hud.reset();
    this.state = new GameState(this.events, this.world, mode, checkpoint);
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
    this.restoreGameFocus();
    this.audio.apply(this.settings, false);
    this.audio.playArea();
    this.game?.scene.stop(previous);
    const next = stageScenes[this.state.snapshot().stage];
    this.game?.scene.start(next);
  }

  private lastScene = 'Level1Scene';

  frame(frame: GameFrame, current: string): string {
    this.lastScene = current;
    if (frame.stage === 'complete' || frame.stage === 'defeat') {
      if (!this.paused) this.finish(frame);
      return '';
    }
    if (frame.stage === 'reveal' && !this.attemptedOutro) {
      this.attemptedOutro = true;
      const finish = () => {
        this.paused = false;
        this.command({ type: 'complete-reveal' });
      };
      const resumeReveal = () => {
        this.paused = false;
        this.audio.playArea('apartment');
        this.overlay.hidden = true;
        this.overlay.replaceChildren();
        this.restoreGameFocus();
      };
      if (this.playCinematic('outro', this.locale.stage.complete, finish, resumeReveal)) {
        this.paused = true;
        this.hud.hide();
        return '';
      }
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
    this.dismissOverlay = undefined;
    this.game?.scene.stop(this.lastScene);
    this.game?.scene.start('MainMenuScene');
  }

  private pause(focusAction?: string): void {
    this.paused = true;
    this.dismissOverlay = () => {
      this.unpause();
    };
    this.audio.apply(this.settings, true);
    const { menu } = this.locale;
    const panel = this.panel(menu.pause);
    const resume = this.button(
      menu.resumeGame,
      () => {
        this.unpause();
      },
      'primary',
      'resume',
    );
    const settings = this.button(
      menu.settings,
      () => {
        this.showSettings(true);
      },
      '',
      'settings',
    );
    const toMenu = this.button(
      menu.menu,
      () => {
        this.toMenu();
      },
      '',
      'menu',
    );
    panel.append(element('p', 'controls', menu.controls), resume, settings, toMenu);
    const focusTarget = focusAction
      ? panel.querySelector<HTMLElement>('[data-action="' + focusAction + '"]')
      : resume;
    this.replace('modal', [panel], focusTarget ?? resume);
  }

  private unpause(): void {
    this.paused = false;
    this.dismissOverlay = undefined;
    this.audio.apply(this.settings, false);
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
    this.restoreGameFocus();
  }

  private change<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.options.update(key, value);
    this.audio.apply(this.settings, this.paused);
    if (key === 'language' && this.state) {
      const current = this.state.snapshot();
      if (current.stage !== 'complete' && current.stage !== 'defeat')
        this.hud.render(current, this.locale);
    }
  }

  private showSettings(inGame: boolean): void {
    const close = () => {
      if (inGame) this.pause('settings');
      else this.showMenu('settings');
    };
    this.dismissOverlay = close;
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
    const spanish = this.settings.language === 'es';
    const fullscreenStatus = element('p', 'status');
    fullscreenStatus.setAttribute('role', 'status');
    const screen = this.view.closest('#app') ?? document.documentElement;
    const fullscreen = element('input');
    fullscreen.type = 'checkbox';
    fullscreen.dataset.action = 'fullscreen';
    fullscreen.disabled = !document.fullscreenEnabled;
    fullscreen.addEventListener('change', () => {
      fullscreenStatus.textContent = '';
      const change = fullscreen.checked ? screen.requestFullscreen() : document.exitFullscreen();
      void change.catch(() => {
        this.syncFullscreen();
        fullscreenStatus.textContent = spanish
          ? 'No se pudo cambiar el modo de pantalla.'
          : 'Could not change the display mode.';
      });
    });
    const fullscreenLabel = element(
      'label',
      'setting',
      spanish ? 'Pantalla completa' : 'Full screen',
    );
    fullscreenLabel.append(fullscreen);
    panel.append(
      volumeLabel,
      fullscreenLabel,
      fullscreenStatus,
      this.button(locale.menu.back, close, '', 'back'),
    );
    this.replace(inGame ? 'modal' : 'cover modal', [panel], select);
    this.syncFullscreen();
  }

  private credits(): void {
    const close = () => {
      this.showMenu('credits');
    };
    if (
      this.playCinematic('credits', this.locale.menu.credits, close, () => {
        this.creditNames(close);
      })
    )
      return;
    this.creditNames(close);
  }

  private creditNames(close: () => void): void {
    this.dismissOverlay = close;
    const { menu, credits } = this.locale;
    const panel = this.panel(menu.credits);
    const roles = element('dl', 'credits');
    for (const [label, names] of [
      [credits.technical, 'Jairo · Janine · María · Britt · Leonardo'],
      [credits.art, 'Mely'],
      [credits.audio, 'Angel · Amaru'],
      [credits.script, 'Daniel · Paula · David'],
    ])
      roles.append(element('dt', '', label), element('dd', '', names));
    const back = this.button(menu.back, close, '', 'back');
    panel.append(roles, back);
    this.replace('cover modal', [panel], back);
  }

  private quit(): void {
    const close = () => {
      this.showMenu('quit');
    };
    this.dismissOverlay = close;
    const { menu } = this.locale;
    const panel = this.panel(menu.closed);
    const back = this.button(menu.return, close, '', 'return');
    panel.append(back);
    this.replace('terminal modal', [panel], back);
  }

  private async ranking(fromResult = false): Promise<void> {
    const close = () => {
      const frame = this.state?.snapshot();
      if (fromResult && frame) this.finish(frame);
      else this.showMenu('rank');
    };
    this.dismissOverlay = close;
    const { menu, ranking, hud } = this.locale;
    const panel = this.panel(menu.rank);
    const table = element('div', 'rankings', ranking.loading);
    const back = this.button(menu.back, close, '', 'back');
    panel.append(table, back);
    this.replace(fromResult ? 'modal' : 'cover modal', [panel], back);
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
    this.dismissOverlay = undefined;
    this.audio.apply(this.settings, true);
    this.hud.hide();
    const locale = this.locale;
    if (frame.stage === 'complete') saveCheckpoint(null);
    const title = frame.stage === 'complete' ? locale.stage.complete : locale.stage.defeat;
    const cinematic =
      frame.outcome === 'captured'
        ? 'gameover-police'
        : frame.stage === 'defeat' &&
            (frame.outcome === 'shooter' || frame.reality.reality === 'fracture')
          ? 'gameover-fracture'
          : undefined;
    if (!this.viewedResult && cinematic) {
      this.viewedResult = true;
      if (
        this.playCinematic(cinematic, title, () => {
          this.finish(frame);
        })
      )
        return;
    }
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
    const restart = this.button(
      locale.menu.restart,
      () => {
        this.openRun(
          this.mode,
          (frame.stage === 'defeat' ? this.retryCheckpoint : this.initialCheckpoint) ?? undefined,
        );
      },
      'primary',
      'restart',
    );
    panel.append(
      restart,
      this.button(
        locale.menu.menu,
        () => {
          this.toMenu();
        },
        '',
        'menu',
      ),
    );
    this.replace('modal', [panel], restart);
  }

  private playCinematic(
    key: Cinematic,
    title: string,
    onEnd: () => void,
    onError: () => void = onEnd,
    startMode?: Mode,
  ): boolean {
    const source = cinematicSource(key, this.settings.language);
    if (!source) return false;
    const labelKey = key === 'start' ? (startMode ?? 'story') : key;
    const isIntro = key === 'intro';
    const panel = element('section', 'cinematic-screen');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', title);
    const video = element('video', 'cinematic-video');
    video.tabIndex = -1;
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    video.playsInline = true;
    video.muted = !isIntro && this.settings.mute;
    const volume = this.settings.volume;
    video.volume = isIntro && volume === 0 ? 0.65 : volume;
    video.src = source;
    let active = true;
    const cleanup = () => {
      active = false;
      video.removeEventListener('ended', finish);
      video.removeEventListener('error', fail);
      video.pause();
      video.removeAttribute('src');
      video.load();
      this.closeCinematic = undefined;
      this.dismissOverlay = undefined;
    };
    const finish = () => {
      if (!active) return;
      cleanup();
      onEnd();
    };
    const fail = () => {
      if (!active) return;
      cleanup();
      onError();
    };
    video.addEventListener('ended', finish, { once: true });
    video.addEventListener('error', fail, { once: true });
    this.closeCinematic = cleanup;
    this.audio.playArea();
    const language = this.settings.language;
    const skip = this.button(cinematicSkipLabels[labelKey][language], finish, 'cinematic-skip');
    const showSkip = () => {
      if (!active) return;
      this.dismissOverlay = finish;
      panel.append(skip);
      skip.focus({ preventScroll: true });
    };
    this.dismissOverlay = isIntro ? undefined : finish;
    panel.append(video);
    if (!isIntro) panel.append(skip);
    this.replace('cinematic cinematic-immersive', [panel], isIntro ? null : skip);
    void video
      .play()
      .then(() => {
        if (isIntro) showSkip();
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') {
          fail();
          return;
        }
        if (isIntro) {
          this.readyToStart(() => {
            this.replace('cinematic cinematic-immersive', [panel]);
            void video.play().then(showSkip).catch(fail);
          });
        } else if (!video.muted) {
          video.muted = true;
          void video.play().catch(fail);
        } else {
          fail();
        }
      });
    return true;
  }

  private scoreForm(result: PlayResult): HTMLElement {
    const { ranking } = this.locale;
    const form = element('form', 'score-form');
    const input = element('input');
    input.name = 'nickname';
    // Phaser captures movement keys at window level. Keep the form's native editing behavior.
    for (const type of ['keydown', 'keyup']) {
      input.addEventListener(type, (event) => {
        if (event instanceof KeyboardEvent && event.key !== 'Tab' && event.key !== 'Escape')
          event.stopPropagation();
      });
    }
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
