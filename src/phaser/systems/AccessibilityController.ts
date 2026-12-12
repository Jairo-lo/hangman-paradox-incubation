import type { CampaignSave } from '../../domain/state/GameState';
import type { Language } from './i18n';

export interface Settings {
  language: Language;
  shake: boolean;
  flashes: boolean;
  mute: boolean;
  volume: number;
  telemetry: boolean;
}
export const languageNames = { es: 'Español', en: 'English' };
const settingsKey = 'hangman.settings.v1';
const checkpointKey = 'hangman.checkpoint.v1';

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as unknown;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be disabled for embedded or private sessions.
  }
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

function clampVolume(value: unknown, fallback = 0.65): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;
}

export class AccessibilityController {
  current: Settings;
  private readonly listeners = new Set<(settings: Settings) => void>();

  constructor() {
    const reduced = prefersReducedMotion();
    const source = read(settingsKey) as Partial<Settings> | null;
    this.current = {
      language: source?.language === 'en' ? 'en' : 'es',
      shake: typeof source?.shake === 'boolean' ? source.shake : reduced,
      flashes: typeof source?.flashes === 'boolean' ? source.flashes : reduced,
      mute: source?.mute === true,
      volume: clampVolume(source?.volume),
      telemetry: source?.telemetry === true,
    };
  }

  subscribe(listener: (settings: Settings) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  update<K extends keyof Settings>(key: K, value: Settings[K]): void {
    const normalized = (
      key === 'volume' ? clampVolume(value, this.current.volume) : value
    ) as Settings[K];
    this.current[key] = normalized;
    write(settingsKey, this.current);
    for (const listener of [...this.listeners]) listener({ ...this.current });
  }
}

export function loadCheckpoint(): CampaignSave | null {
  const save = read(checkpointKey) as Partial<CampaignSave> | null;
  if (
    !save ||
    (save.level !== 2 && save.level !== 3) ||
    !Number.isInteger(save.victims) ||
    (save.victims ?? -1) < 0 ||
    typeof save.life !== 'number' ||
    !Number.isFinite(save.life) ||
    save.life <= 0 ||
    save.life > 100 ||
    !Number.isInteger(save.points) ||
    !save.inventory ||
    !save.reality ||
    !['normal', 'fracture'].includes(save.reality.reality) ||
    ![
      save.reality.value,
      save.reality.cooldown,
      save.reality.fractures,
      save.reality.remaining,
      save.inventory.durability,
      save.inventory.calmers,
    ].every((value) => Number.isFinite(value) && value >= 0) ||
    ![null, 'bottle', 'branch', 'stone', 'axe'].includes(save.inventory.weapon)
  )
    return null;
  return save as CampaignSave;
}

export function saveCheckpoint(value: CampaignSave | null): void {
  write(checkpointKey, value);
}
