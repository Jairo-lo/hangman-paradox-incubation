export type Level = 1 | 2 | 3;
export type Mode = 'story' | 'survivor';
export type Stage =
  | 'street'
  | 'building'
  | 'apartment'
  | 'shooter'
  | 'reveal'
  | 'survivor'
  | 'complete'
  | 'defeat';
export const entryStages = { 1: 'street', 2: 'building', 3: 'apartment' } as const;

export class LevelFlow {
  private defeatedLevel: Level = 3;
  constructor(private current: Stage) {}

  get stage(): Stage {
    return this.current;
  }

  advance(): Stage {
    const next: Partial<Record<Stage, Stage>> = {
      street: 'building',
      building: 'apartment',
      apartment: 'shooter',
      shooter: 'reveal',
      reveal: 'complete',
    };
    this.current = next[this.current] ?? this.current;
    return this.current;
  }

  defeat(): void {
    if (this.current === 'complete' || this.current === 'defeat') return;
    this.defeatedLevel = this.level();
    this.current = 'defeat';
  }

  level(): Level {
    if (this.current === 'defeat') return this.defeatedLevel;
    if (this.current === 'street' || this.current === 'survivor') return 1;
    if (this.current === 'building') return 2;
    return 3;
  }
}
