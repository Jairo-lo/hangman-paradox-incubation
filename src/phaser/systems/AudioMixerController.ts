import type { Sound } from '../../domain/state/GameState';
import type { Settings } from './AccessibilityController';
import type { Language } from './i18n';

export type AudioArea = 'menu' | 'street' | 'building' | 'apartment';
export type AudioCodec = 'ogg' | 'mp3';

export interface AreaTrackSpec {
  readonly bpm: number;
  readonly crossfadeBeats: number;
  readonly loopStart: number;
}

export interface SoundSpec {
  readonly clip: string;
  readonly gain: number;
  readonly minIntervalSeconds: number;
  readonly maxLatencySeconds: number;
}

export interface AudioMixerSnapshot {
  readonly area: AudioArea | undefined;
  readonly bpm: number;
  readonly crossfadeSeconds: number;
  readonly loopEnd: number;
  readonly blend: number;
  readonly normalGain: number;
  readonly fractureGain: number;
  readonly activeCodec: AudioCodec | undefined;
  readonly lastSound: string | undefined;
  readonly lastVoice: string | undefined;
  readonly muted: boolean;
}

export const AREA_TRACKS: Readonly<Record<AudioArea, AreaTrackSpec>> = {
  menu: { bpm: 96, crossfadeBeats: 0.5, loopStart: 0 },
  street: { bpm: 96, crossfadeBeats: 0.5, loopStart: 0 },
  building: { bpm: 96, crossfadeBeats: 0.5, loopStart: 0 },
  apartment: { bpm: 96, crossfadeBeats: 0.5, loopStart: 0 },
};

export const SOUND_TABLE: Readonly<Record<Sound, SoundSpec>> = {
  collision: { clip: 'collision', gain: 0.44, minIntervalSeconds: 0.08, maxLatencySeconds: 0.42 },
  'strike-bottle': {
    clip: 'strike-bottle',
    gain: 0.42,
    minIntervalSeconds: 0.08,
    maxLatencySeconds: 0.42,
  },
  'strike-branch': {
    clip: 'strike-branch',
    gain: 0.42,
    minIntervalSeconds: 0.08,
    maxLatencySeconds: 0.42,
  },
  'strike-stone': {
    clip: 'strike-stone',
    gain: 0.4,
    minIntervalSeconds: 0.08,
    maxLatencySeconds: 0.42,
  },
  'strike-axe': {
    clip: 'strike-axe',
    gain: 0.45,
    minIntervalSeconds: 0.08,
    maxLatencySeconds: 0.42,
  },
  shot: { clip: 'shot', gain: 0.44, minIntervalSeconds: 0.06, maxLatencySeconds: 0.42 },
  pickup: { clip: 'pickup', gain: 0.38, minIntervalSeconds: 0.08, maxLatencySeconds: 0.42 },
  calmer: { clip: 'calmer', gain: 0.4, minIntervalSeconds: 0.12, maxLatencySeconds: 0.42 },
  door: { clip: 'door', gain: 0.4, minIntervalSeconds: 0.12, maxLatencySeconds: 0.42 },
  elevator: { clip: 'elevator', gain: 0.38, minIntervalSeconds: 0.2, maxLatencySeconds: 0.42 },
  glass: { clip: 'glass', gain: 0.42, minIntervalSeconds: 0.1, maxLatencySeconds: 0.42 },
  fracture: { clip: 'fracture', gain: 0.46, minIntervalSeconds: 0.25, maxLatencySeconds: 0.42 },
  footstep: { clip: 'footstep', gain: 0.21, minIntervalSeconds: 0.15, maxLatencySeconds: 0.42 },
  'npc-footstep': {
    clip: 'footstep',
    gain: 0.13,
    minIntervalSeconds: 0.45,
    maxLatencySeconds: 0.2,
  },
};

export const MENU_BGM_GAIN = 0.72;
export const VOICE_GAIN = 0.72;

export function voiceClipName(language: Language, key: string): string {
  if (key === 'axe-0' || key === 'shooter-0') return 'cuy-angelo';
  if (key === 'news-0') return 'news';
  return `${language}-${key}`;
}

export class AudioMixerController {
  private context?: AudioContext;
  private master?: GainNode;
  private low?: BiquadFilterNode;
  private distortion?: GainNode;
  private reverb?: GainNode;
  private normal?: GainNode;
  private fracture?: GainNode;
  private sources: AudioBufferSourceNode[] = [];
  private activeVoice?: AudioBufferSourceNode;
  private decoded = new Map<string, Promise<AudioBuffer>>();
  private lastPlayedAt = new Map<string, number>();
  private area?: AudioArea;
  private pendingArea?: AudioArea;
  private version = 0;
  private voiceSerial = 0;
  private heartbeat = 0;
  private settings?: Settings;
  private loopEnd = 0;
  private blend = 0;
  private normalGain = 1;
  private fractureGain = 0;
  private activeCodec?: AudioCodec;
  private lastSound?: string;
  private lastVoice?: string;

  snapshot(): AudioMixerSnapshot {
    const track = this.area ? AREA_TRACKS[this.area] : AREA_TRACKS.street;
    const crossfadeSeconds = (60 / track.bpm) * track.crossfadeBeats;
    return {
      area: this.area,
      bpm: track.bpm,
      crossfadeSeconds,
      loopEnd: this.loopEnd,
      blend: this.blend,
      normalGain: this.normalGain,
      fractureGain: this.fractureGain,
      activeCodec: this.activeCodec,
      lastSound: this.lastSound,
      lastVoice: this.lastVoice,
      muted: this.settings?.mute === true,
    };
  }

  unlock(): void {
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      const ctx = new AudioContext();
      const master = ctx.createGain();
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 7200;
      const distortion = ctx.createGain();
      distortion.gain.value = 0;
      const shape = ctx.createWaveShaper();
      shape.curve = Float32Array.from({ length: 257 }, (_, x) => Math.tanh((x - 128) / 34));
      const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
      for (let channel = 0; channel < 2; channel += 1) {
        const samples = impulse.getChannelData(channel);
        for (let i = 0; i < samples.length; i += 1)
          samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3 * 0.4;
      }
      const convolver = ctx.createConvolver();
      convolver.buffer = impulse;
      const reverb = ctx.createGain();
      reverb.gain.value = 0;
      low.connect(master);
      low.connect(shape).connect(distortion).connect(master);
      low.connect(convolver).connect(reverb).connect(master);
      master.connect(ctx.destination);
      this.context = ctx;
      this.master = master;
      this.low = low;
      this.reverb = reverb;
      this.distortion = distortion;
      master.gain.value = 0;
      if (this.settings) this.apply(this.settings, false);
    }
    void this.context.resume().catch(() => undefined);
    if (this.pendingArea && this.pendingArea !== this.area) {
      const next = this.pendingArea;
      this.pendingArea = undefined;
      this.playArea(next);
    }
  }

  apply(settings: Settings, paused: boolean): void {
    this.settings = settings;
    if (settings.mute || paused) {
      this.voiceSerial += 1;
      this.stopVoice();
    }
    if (this.context && this.master) {
      const volume = Number.isFinite(settings.volume)
        ? Math.max(0, Math.min(1, settings.volume))
        : 0.65;
      this.master.gain.setTargetAtTime(
        settings.mute ? 0 : volume * (paused ? 0.18 : 0.75),
        this.context.currentTime,
        0.12,
      );
    }
  }

  menuNavigate(settings: Settings): void {
    if (settings.mute || settings.volume <= 0) return;
    this.unlock();
    const context = this.context;
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(520, now);
    tone.frequency.exponentialRampToValueAtTime(740, now + 0.055);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(settings.volume * 0.045, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    tone.connect(gain).connect(context.destination);
    tone.onended = () => {
      tone.disconnect();
      gain.disconnect();
    };
    tone.start(now);
    tone.stop(now + 0.08);
  }

  stopVoice(): void {
    if (!this.activeVoice) return;
    const current = this.activeVoice;
    this.activeVoice = undefined;
    try {
      current.stop();
    } catch {
      // Source may have already finished naturally.
    }
  }

  private load(path: string): Promise<AudioBuffer> {
    const cached = this.decoded.get(path);
    if (cached) return cached;
    const ctx = this.context;
    if (!ctx) return Promise.reject(new Error('Audio context unavailable'));
    const format = async (extension: AudioCodec) => {
      const response = await fetch(
        new URL('assets/audio/' + path + '.' + extension, document.baseURI),
      );
      if (!response.ok) throw new Error('Audio unavailable');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      this.activeCodec = extension;
      return buffer;
    };
    const pending = format('ogg')
      .catch(() => format('mp3'))
      .catch((error: unknown) => {
        this.decoded.delete(path);
        throw error;
      });
    this.decoded.set(path, pending);
    return pending;
  }

  playArea(area?: AudioArea): void {
    const ctx = this.context;
    const low = this.low;
    const master = this.master;
    if (!ctx || !low || !master) {
      this.pendingArea = area;
      return;
    }
    this.pendingArea = undefined;
    if (area === this.area) return;
    this.area = area;
    const generation = ++this.version;
    this.voiceSerial += 1;
    this.stopVoice();
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Ignore already-stopped sources.
      }
    }
    this.sources = [];
    this.normal = undefined;
    this.fracture = undefined;
    this.loopEnd = 0;
    if (!area) return;
    if (area === 'menu') {
      this.blend = 0;
      this.normalGain = 1;
      this.fractureGain = 0;
      void this.load('bgm/menu')
        .then((buffer) => {
          if (generation !== this.version) return;
          const gain = ctx.createGain();
          gain.gain.value = MENU_BGM_GAIN;
          gain.connect(master);
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.loopStart = 0;
          if (buffer.duration > 0) {
            source.loopEnd = buffer.duration;
            this.loopEnd = buffer.duration;
          }
          source.connect(gain);
          source.onended = () => {
            source.disconnect();
            gain.disconnect();
          };
          source.start(ctx.currentTime + 0.05, 0);
          this.sources.push(source);
        })
        .catch(() => {
          if (generation === this.version) this.area = undefined;
        });
      return;
    }
    const track = AREA_TRACKS[area];
    void Promise.all([this.load('bgm/' + area + '-normal'), this.load('bgm/' + area + '-fracture')])
      .then(([normal, fracture]) => {
        if (generation !== this.version) return;
        this.normal = ctx.createGain();
        this.fracture = ctx.createGain();
        const phase = ctx.currentTime + 0.05;
        const sharedLoopEnd = Math.min(normal.duration, fracture.duration);
        const loopStart = Math.min(track.loopStart, Math.max(0, sharedLoopEnd - 0.05));
        this.loopEnd = sharedLoopEnd;
        const pairs: readonly [AudioBuffer, GainNode, number][] = [
          [normal, this.normal, this.normalGain],
          [fracture, this.fracture, this.fractureGain],
        ];
        for (const [buffer, gain, initialGain] of pairs) {
          gain.gain.value = initialGain;
          gain.connect(low);
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.loopStart = loopStart;
          if (sharedLoopEnd > loopStart) source.loopEnd = sharedLoopEnd;
          source.connect(gain);
          source.onended = () => {
            source.disconnect();
            gain.disconnect();
          };
          source.start(phase, loopStart);
          this.sources.push(source);
        }
      })
      .catch(() => {
        if (generation === this.version) this.area = undefined;
      });
  }

  tick(seconds: number, strain: number, fractured: boolean): void {
    const ctx = this.context;
    if (!ctx || !this.low || !this.reverb || !this.distortion) return;
    const dt = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
    const clampedStrain = Number.isFinite(strain) ? Math.max(0, Math.min(1, strain)) : 0;
    const track = this.area ? AREA_TRACKS[this.area] : AREA_TRACKS.street;
    const crossfade = (60 / track.bpm) * track.crossfadeBeats;
    const blend = fractured ? 1 : clampedStrain * 0.25;
    const angle = blend * (Math.PI / 2);
    const normalGain = Math.cos(angle);
    const fractureGain = Math.sin(angle);
    this.blend = blend;
    this.normalGain = normalGain;
    this.fractureGain = fractureGain;

    this.normal?.gain.setTargetAtTime(normalGain, ctx.currentTime, crossfade);
    this.fracture?.gain.setTargetAtTime(fractureGain, ctx.currentTime, crossfade);
    this.low.frequency.setTargetAtTime(7200 - blend * 5700, ctx.currentTime, crossfade * 0.8);
    this.reverb.gain.setTargetAtTime(blend * 0.16, ctx.currentTime, crossfade * 0.8);
    this.distortion.gain.setTargetAtTime(blend * 0.09, ctx.currentTime, crossfade * 0.8);
    this.heartbeat -= dt;
    if (this.heartbeat <= 0 && (fractured || clampedStrain > 0.25)) {
      this.heartbeat = 60 / (fractured ? 140 : 60 + clampedStrain * 80);
      this.effect(
        fractured ? 'sfx/heartbeat-fast' : 'sfx/heartbeat',
        0.24 + clampedStrain * 0.32,
        false,
        0.42,
      );
    }
  }

  sound(sound: Sound): void {
    const ctx = this.context;
    const spec = SOUND_TABLE[sound];
    const clip =
      (sound === 'footstep' || sound === 'npc-footstep') && this.area !== 'street'
        ? 'footstep-wood'
        : spec.clip;
    if (ctx) {
      const previous = this.lastPlayedAt.get(sound);
      if (previous !== undefined && ctx.currentTime - previous < spec.minIntervalSeconds) return;
      this.lastPlayedAt.set(sound, ctx.currentTime);
    }
    this.lastSound = clip;
    this.effect('sfx/' + clip, spec.gain, false, spec.maxLatencySeconds);
  }

  voice(language: Language, key: string): void {
    const serial = ++this.voiceSerial;
    this.stopVoice();
    if (!key) return;
    const clip = voiceClipName(language, key);
    this.lastVoice = clip;
    this.effect('voice/' + clip, VOICE_GAIN, true, Number.POSITIVE_INFINITY, serial);
  }

  private effect(
    path: string,
    volume: number,
    clean = false,
    maxLatency = 0.42,
    voiceSerial?: number,
  ): void {
    const ctx = this.context;
    const destination = clean ? this.master : this.low;
    if (!ctx || !destination || this.settings?.mute) return;
    const version = this.version;
    const started = ctx.currentTime;
    void this.load(path)
      .then((buffer) => {
        if (version !== this.version) return;
        if (voiceSerial !== undefined && voiceSerial !== this.voiceSerial) return;
        if (!clean && ctx.currentTime - started > maxLatency) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.value = volume;
        source.connect(gain).connect(destination);
        if (voiceSerial !== undefined) this.activeVoice = source;
        source.onended = () => {
          if (this.activeVoice === source) this.activeVoice = undefined;
          source.disconnect();
          gain.disconnect();
        };
        source.start();
      })
      .catch(() => undefined);
  }
}
