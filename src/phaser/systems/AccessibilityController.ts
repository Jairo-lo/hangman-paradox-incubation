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

export class AccessibilityController {
  current: Settings;

  constructor() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const source = read(settingsKey) as Partial<Settings> | null;
    this.current = {
      language: source?.language === 'en' ? 'en' : 'es',
      shake: typeof source?.shake === 'boolean' ? source.shake : reduced,
      flashes: typeof source?.flashes === 'boolean' ? source.flashes : reduced,
      mute: source?.mute === true,
      volume: typeof source?.volume === 'number' ? Math.min(1, Math.max(0, source.volume)) : 0.65,
      telemetry: source?.telemetry === true,
    };
  }

  update<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.current[key] = value;
    write(settingsKey, this.current);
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
