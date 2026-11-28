import type Phaser from 'phaser';
import type { GameEvents } from '../../domain/state/GameState';
import type { Locale } from './i18n';

type Cue = GameEvents['cue'];

const speaker: Partial<Record<Cue, readonly number[]>> = {
  wake: [0, 2],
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

export class DialogueTrack {
  private queue: { cue: Cue; line: number }[] = [];
  private remaining = 0;
  private startLine = false;

  reset(): void {
    this.queue = [];
    this.remaining = 0;
    this.startLine = false;
  }

  add(cue: Cue, locale: Locale): void {
    if (cue === 'reveal' || cue === 'fracture') this.reset();
    const incoming = locale.dialogue[cue].map((_text, line) => ({ cue, line }));
    this.queue.push(...incoming);
    if (this.remaining === 0) this.startLine = true;
  }

  tick(seconds: number, locale: Locale, voice: (key: string) => void): string {
    const current = this.queue.at(0);
    if (!current) return '';
    const text = locale.dialogue[current.cue][current.line];
    if (this.startLine) {
      this.startLine = false;
      this.remaining = Math.max(1.95, Math.min(4.6, text.length / 24 + 0.9));
      if (speaker[current.cue]?.includes(current.line))
        voice(current.cue + '-' + String(current.line));
    }
    this.remaining = Math.max(0, this.remaining - seconds);
    if (this.remaining === 0) this.skipLine();
    return text;
  }

  get active(): boolean {
    return this.queue.length > 0;
  }

  skipLine(): void {
    this.queue.shift();
    this.remaining = 0;
    this.startLine = this.active;
  }
}

export class DialogueBubbleRenderer {
  private readonly label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.label = scene.add
      .text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '32px',
        color: '#f4eedf',
        backgroundColor: '#11151e',
        padding: { x: 23, y: 15 },
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5, 1)
      .setDepth(140);
  }

  update(text: string, x: number, y: number): void {
    if (this.label.text !== text) this.label.setText(text);
    this.label
      .setPosition(Math.max(303, Math.min(1617, x)), Math.max(320, y))
      .setVisible(Boolean(text));
  }
}
