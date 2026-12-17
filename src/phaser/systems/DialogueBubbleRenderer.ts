import type Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config/LaneConstants';
import type { Locale } from './i18n';

export type Cue = keyof Locale['dialogue'];

export interface DialogueEntry {
  readonly cue: Cue;
  readonly line: number;
}

export interface DialogueBubbleSnapshot {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
}

export const VOICED_LINES: Readonly<Partial<Record<Cue, readonly number[]>>> = {
  wake: [0, 2],
  news: [0],
  lanes: [1],
  fracture: [1],
  recover: [1],
  pursuit: [0, 1],
  entry: [1],
  doors: [0],
  axe: [0],
  shadow: [0],
  shooter: [0],
  reveal: [1, 3, 4, 6, 7],
};

export const BUBBLE_BOUNDS = {
  minX: 303,
  maxX: WIDTH - 303,
  minY: 320,
  maxY: HEIGHT - 120,
  wrapWidth: 520,
} as const;

export class DialogueTrack {
  private queue: DialogueEntry[] = [];
  private remaining = 0;
  private startLine = false;
  private currentVoiced = false;
  private stopVoicePending = false;

  reset(): void {
    if (this.currentVoiced) this.stopVoicePending = true;
    this.queue = [];
    this.remaining = 0;
    this.startLine = false;
    this.currentVoiced = false;
  }

  add(cue: Cue, locale: Locale): void {
    if (cue === 'reveal' || cue === 'fracture') this.reset();
    const lines = locale.dialogue[cue];
    const incoming = lines.map((_text, line) => ({ cue, line }));
    this.queue.push(...incoming);
    if (this.remaining === 0 && incoming.length > 0) this.startLine = true;
  }

  tick(seconds: number, locale: Locale, voice: (key: string) => void): string {
    const current = this.queue.at(0);
    if (!current) {
      if (this.stopVoicePending) {
        this.stopVoicePending = false;
        voice('');
      }
      return '';
    }
    const text = locale.dialogue[current.cue].at(current.line);
    if (text === undefined) {
      this.advanceLine();
      return '';
    }
    const dt = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
    if (this.startLine) {
      this.startLine = false;
      const cuyLine = (current.cue === 'axe' || current.cue === 'shooter') && current.line === 0;
      const newsLine = current.cue === 'news' && current.line === 0;
      this.remaining = cuyLine
        ? 7.2
        : newsLine
          ? 9.2
          : Math.max(1.95, Math.min(4.6, text.length / 24 + 0.9));
      if (VOICED_LINES[current.cue]?.includes(current.line)) {
        this.currentVoiced = true;
        this.stopVoicePending = false;
        voice(current.cue + '-' + String(current.line));
      } else {
        this.currentVoiced = false;
        if (this.stopVoicePending) {
          this.stopVoicePending = false;
          voice('');
        }
      }
    } else if (this.stopVoicePending) {
      this.stopVoicePending = false;
      voice('');
    }
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining === 0) this.advanceLine();
    return text;
  }

  get active(): boolean {
    return this.queue.length > 0;
  }

  get pending(): number {
    return this.queue.length;
  }

  currentEntry(): DialogueEntry | undefined {
    const entry = this.queue.at(0);
    return entry ? { ...entry } : undefined;
  }

  skipLine(): void {
    if (this.currentVoiced) this.stopVoicePending = true;
    this.advanceLine();
  }

  private advanceLine(): void {
    this.queue.shift();
    this.remaining = 0;
    this.currentVoiced = false;
    this.startLine = this.active;
  }
}

export class DialogueBubbleRenderer {
  private readonly label: Phaser.GameObjects.Text;
  private lastState: DialogueBubbleSnapshot = {
    text: '',
    x: BUBBLE_BOUNDS.minX,
    y: BUBBLE_BOUNDS.minY,
    visible: false,
  };

  constructor(scene: Phaser.Scene) {
    this.label = scene.add
      .text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '32px',
        color: '#f4eedf',
        backgroundColor: '#11151e',
        align: 'center',
        lineSpacing: 6,
        padding: { x: 23, y: 15 },
        wordWrap: { width: BUBBLE_BOUNDS.wrapWidth },
      })
      .setOrigin(0.5, 1)
      .setDepth(140);
  }

  snapshot(): DialogueBubbleSnapshot {
    return { ...this.lastState };
  }

  update(text: string, x: number, y: number): void {
    const safeX = Number.isFinite(x) ? x : this.lastState.x;
    const safeY = Number.isFinite(y) ? y : this.lastState.y;
    const clampedX = Math.max(BUBBLE_BOUNDS.minX, Math.min(BUBBLE_BOUNDS.maxX, safeX));
    const clampedY = Math.max(BUBBLE_BOUNDS.minY, Math.min(BUBBLE_BOUNDS.maxY, safeY));
    const visible = Boolean(text);
    if (this.label.text !== text) this.label.setText(text);
    this.label.setPosition(clampedX, clampedY).setVisible(visible);
    this.lastState = { text, x: clampedX, y: clampedY, visible };
  }
}
