import type { Sound } from '../../domain/state/GameState';
import type { Settings } from './AccessibilityController';
import type { Language } from './i18n';

type Area = 'street' | 'building' | 'apartment';

export class AudioMixerController {
  private context?: AudioContext;
  private master?: GainNode;
  private low?: BiquadFilterNode;
  private distortion?: GainNode;
  private reverb?: GainNode;
  private normal?: GainNode;
  private fracture?: GainNode;
  private sources: AudioBufferSourceNode[] = [];
  private decoded = new Map<string, Promise<AudioBuffer>>();
  private area?: Area;
  private version = 0;
  private heartbeat = 0;
  private settings?: Settings;

  unlock(): void {
    if (!this.context) {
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
    }
    void this.context.resume().catch(() => undefined);
  }

  apply(settings: Settings, paused: boolean): void {
    this.settings = settings;
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(
        settings.mute ? 0 : settings.volume * (paused ? 0.18 : 0.75),
        this.context.currentTime,
        0.12,
      );
    }
  }

  private load(path: string): Promise<AudioBuffer> {
    const cached = this.decoded.get(path);
    if (cached) return cached;
    const ctx = this.context;
    if (!ctx) return Promise.reject(new Error('Audio context unavailable'));
    const format = async (extension: string) => {
      const response = await fetch(
        new URL('assets/audio/' + path + '.' + extension, document.baseURI),
      );
      if (!response.ok) throw new Error('Audio unavailable');
      return ctx.decodeAudioData(await response.arrayBuffer());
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

  playArea(area?: Area): void {
    const ctx = this.context;
    const low = this.low;
    if (!ctx || !low || area === this.area) return;
    this.area = area;
    const generation = ++this.version;
    for (const source of this.sources) source.stop();
    this.sources = [];
    if (!area) return;
    void Promise.all([this.load('bgm/' + area + '-normal'), this.load('bgm/' + area + '-fracture')])
      .then(([normal, fracture]) => {
        if (generation !== this.version) return;
        this.normal = ctx.createGain();
        this.fracture = ctx.createGain();
        const phase = ctx.currentTime + 0.05;
        for (const [buffer, gain] of [
          [normal, this.normal],
          [fracture, this.fracture],
        ] as const) {
          gain.gain.value = 0;
          gain.connect(low);
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(gain);
          source.onended = () => {
            source.disconnect();
            gain.disconnect();
          };
          source.start(phase);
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
    const blend = fractured ? 1 : strain * 0.25;
    this.normal?.gain.setTargetAtTime(1 - blend, ctx.currentTime, 0.32);
    this.fracture?.gain.setTargetAtTime(blend, ctx.currentTime, 0.32);
    this.low.frequency.setTargetAtTime(7200 - blend * 5700, ctx.currentTime, 0.25);
    this.reverb.gain.setTargetAtTime(blend * 0.16, ctx.currentTime, 0.25);
    this.distortion.gain.setTargetAtTime(blend * 0.09, ctx.currentTime, 0.25);
    this.heartbeat -= seconds;
    if (this.heartbeat <= 0 && (fractured || strain > 0.25)) {
      this.heartbeat = 60 / (fractured ? 140 : 60 + strain * 80);
      this.effect(fractured ? 'sfx/heartbeat-fast' : 'sfx/heartbeat', 0.24 + strain * 0.32);
    }
  }

  sound(sound: Sound): void {
    const sample = sound === 'footstep' && this.area !== 'street' ? 'footstep-wood' : sound;
    this.effect('sfx/' + sample, sound === 'footstep' ? 0.21 : 0.4);
  }

  voice(language: Language, key: string): void {
    this.effect('voice/' + language + '-' + key, 0.72, true);
  }

  private effect(path: string, volume: number, clean = false): void {
    const ctx = this.context;
    const destination = clean ? this.master : this.low;
    if (!ctx || !destination || this.settings?.mute) return;
    const version = this.version;
    const started = ctx.currentTime;
    void this.load(path)
      .then((buffer) => {
        if (version !== this.version || (!clean && ctx.currentTime - started > 0.42)) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.value = volume;
        source.connect(gain).connect(destination);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
        source.start();
      })
      .catch(() => undefined);
  }
}
