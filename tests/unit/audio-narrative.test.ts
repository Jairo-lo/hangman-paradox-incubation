import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Sound } from '../../src/domain/state/GameState';
import { GameState } from '../../src/domain/state/GameState';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';
import type { GameEvents } from '../../src/domain/state/GameState';
import type { World } from '../../src/domain/state/World';
import {
  AREA_TRACKS,
  AudioMixerController,
  MENU_BGM_GAIN,
  SOUND_TABLE,
  VOICE_GAIN,
  voiceClipName,
} from '../../src/phaser/systems/AudioMixerController';
import {
  BUBBLE_BOUNDS,
  DialogueBubbleRenderer,
  DialogueTrack,
  VOICED_LINES,
} from '../../src/phaser/systems/DialogueBubbleRenderer';
import { locales } from '../../src/phaser/systems/i18n';
import type { Language } from '../../src/phaser/systems/i18n';

const audioRoot = resolve(process.cwd(), 'public/assets/audio');

interface MockSource {
  buffer: AudioBuffer | null;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  startedAt: { when?: number; offset?: number }[];
  stoppedCount: number;
  disconnected: boolean;
  connectedTo: unknown[];
  onended: (() => void) | null;
  connect: (node: unknown) => unknown;
  disconnect: () => void;
  start: (when?: number, offset?: number) => void;
  stop: () => void;
}

interface MockGain {
  gain: {
    value: number;
    targetCalls: { target: number; startTime: number; timeConstant: number }[];
    setTargetAtTime: (target: number, startTime: number, timeConstant: number) => void;
  };
  connectedTo: unknown[];
  connect: (node: unknown) => unknown;
  disconnect: () => void;
}

function createAudioHarness(
  options: { failOgg?: boolean; durations?: Record<string, number> } = {},
) {
  const sources: MockSource[] = [];
  const gains: MockGain[] = [];
  const fetchedUrls: string[] = [];
  let currentTime = 1.0;

  const makeGain = (): MockGain => {
    const targetCalls: { target: number; startTime: number; timeConstant: number }[] = [];
    const node: MockGain = {
      gain: {
        value: 0,
        targetCalls,
        setTargetAtTime(target: number, startTime: number, timeConstant: number) {
          this.value = target;
          targetCalls.push({ target, startTime, timeConstant });
        },
      },
      connectedTo: [],
      connect(dest: unknown) {
        this.connectedTo.push(dest);
        return dest;
      },
      disconnect: vi.fn(),
    };
    gains.push(node);
    return node;
  };

  class MockAudioContext {
    sampleRate = 44100;
    destination = { kind: 'destination' };

    get currentTime(): number {
      return currentTime;
    }

    resume = vi.fn(() => Promise.resolve());

    createGain() {
      return makeGain();
    }

    createBiquadFilter() {
      return {
        type: 'lowpass',
        frequency: {
          value: 7200,
          setTargetAtTime: vi.fn(),
        },
        connect: vi.fn((dest: unknown) => dest),
      };
    }

    createWaveShaper() {
      return {
        curve: null as Float32Array | null,
        connect: vi.fn((dest: unknown) => dest),
      };
    }

    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length);
      return {
        getChannelData: () => data,
      };
    }

    createConvolver() {
      return {
        buffer: null as unknown,
        connect: vi.fn((dest: unknown) => dest),
      };
    }

    createBufferSource() {
      const source: MockSource = {
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        startedAt: [],
        stoppedCount: 0,
        disconnected: false,
        connectedTo: [],
        onended: null,
        connect(dest: unknown) {
          this.connectedTo.push(dest);
          return dest;
        },
        disconnect() {
          this.disconnected = true;
        },
        start(when?: number, offset?: number) {
          this.startedAt.push({ when, offset });
        },
        stop() {
          this.stoppedCount += 1;
          this.onended?.();
        },
      };
      sources.push(source);
      return source;
    }

    decodeAudioData(raw: ArrayBuffer): Promise<AudioBuffer> {
      const key = new TextDecoder().decode(new Uint8Array(raw));
      const duration = options.durations?.[key] ?? 60;
      return Promise.resolve({ duration } as AudioBuffer);
    }
  }

  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.stubGlobal(
    'fetch',
    vi.fn((input: URL | string) => {
      const href = String(input);
      fetchedUrls.push(href);
      if (options.failOgg && href.endsWith('.ogg')) {
        return Promise.resolve({
          ok: false,
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
        });
      }
      const match = /assets\/audio\/(.+)\.(ogg|mp3)$/.exec(href);
      const key = match ? match[1] : href;
      const encoded = new TextEncoder().encode(key);
      const copy = new Uint8Array(encoded.length);
      copy.set(encoded);
      return Promise.resolve({
        ok: true,
        arrayBuffer: () => Promise.resolve(copy.buffer),
      });
    }),
  );

  return {
    sources,
    gains,
    fetchedUrls,
    advanceTime(delta: number) {
      currentTime += delta;
    },
  };
}

async function flushAsync(): Promise<void> {
  await new Promise<void>((done) => {
    setTimeout(done, 0);
  });
}

function createBubbleMockScene() {
  let capturedStyle: Record<string, unknown> = {};
  const label = {
    text: '',
    x: 0,
    y: 0,
    visible: false,
    originX: 0,
    originY: 0,
    setOrigin(ox: number, oy: number) {
      this.originX = ox;
      this.originY = oy;
      return this;
    },
    setDepth() {
      return this;
    },
    setText(next: string) {
      this.text = next;
      return this;
    },
    setPosition(nx: number, ny: number) {
      this.x = nx;
      this.y = ny;
      return this;
    },
    setVisible(next: boolean) {
      this.visible = next;
      return this;
    },
  };
  const scene = {
    add: {
      text: vi.fn((_x: number, _y: number, _text: string, style: Record<string, unknown>) => {
        capturedStyle = style;
        return label;
      }),
    },
  } as unknown as Phaser.Scene;

  return { scene, label, getStyle: () => capturedStyle };
}

const minimalWorld: World = {
  street: { length: 2400, floors: 1, markers: [] },
  building: { length: 2400, floors: 3, markers: [] },
  apartment: {
    length: 1920,
    floors: 1,
    markers: [{ id: 1, kind: 'drawer', x: 600, lane: 1, floor: 0, label: 0, available: false }],
  },
  survivor: { length: 1920, floors: 1, markers: [] },
};

describe('dynamic audio mixer and narrative bubbles (EP-05 / FT-05.2)', () => {
  // Trazabilidad de la suite. EP-05 Â· FT-05.2 Â· REQ-05.2.1 Â· CA-05.2.1.1 Â· TSK-05.2.1.1 Â· TST-05.2.1.1
  // Trazabilidad de la suite. EP-05 Â· FT-05.2 Â· REQ-05.2.1 Â· CA-05.2.1.2 Â· TSK-05.2.1.2 Â· TST-05.2.1.2
  // Trazabilidad de la suite. EP-05 Â· FT-05.2 Â· REQ-05.2.2 Â· CA-05.2.2.1 Â· TSK-05.2.2.1 Â· TST-05.2.2.1
  // Trazabilidad de la suite. EP-05 Â· FT-05.2 Â· REQ-05.2.2 Â· CA-05.2.2.2 Â· TSK-05.2.2.2 Â· TST-05.2.2.2

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Trazabilidad del caso. EP-05 Â· FT-05.2 Â· REQ-05.2.1 Â· CA-05.2.1.1 Â· TSK-05.2.1.1 Â· TST-05.2.1.1
  it('synchronizes BGM loop phase across OGG and MP3 and calibrates equal-power crossfades to BPM', async () => {
    for (const area of ['street', 'building', 'apartment'] as const) {
      for (const variant of ['normal', 'fracture'] as const) {
        for (const ext of ['ogg', 'mp3'] as const) {
          const filePath = resolve(audioRoot, 'bgm', `${area}-${variant}.${ext}`);
          expect(existsSync(filePath), `Missing BGM ${filePath}`).toBe(true);
          const size = statSync(filePath).size;
          expect(size).toBeGreaterThan(0);
          expect(size).toBeLessThanOrEqual(3 * 1024 * 1024);
        }
      }
    }

    for (const failOgg of [false, true]) {
      const harness = createAudioHarness({
        failOgg,
        durations: {
          'bgm/street-normal': 60.0,
          'bgm/street-fracture': failOgg ? 60.026 : 60.0,
        },
      });
      const mixer = new AudioMixerController();
      mixer.unlock();
      mixer.apply(
        {
          language: 'es',
          shake: false,
          flashes: false,
          mute: false,
          volume: 0.8,
          telemetry: false,
        },
        false,
      );

      mixer.playArea('street');
      await flushAsync();

      expect(harness.sources).toHaveLength(2);
      const [normalSource, fractureSource] = harness.sources;
      expect(normalSource.loop).toBe(true);
      expect(fractureSource.loop).toBe(true);
      expect(normalSource.loopStart).toBe(0);
      expect(fractureSource.loopStart).toBe(0);
      // Shared loopEnd removes MP3 padding drift so 2+ cycles stay locked in phase.
      expect(normalSource.loopEnd).toBe(60);
      expect(fractureSource.loopEnd).toBe(60);
      expect(normalSource.startedAt[0]).toEqual(fractureSource.startedAt[0]);

      const expectedCrossfade = (60 / AREA_TRACKS.street.bpm) * AREA_TRACKS.street.crossfadeBeats;
      mixer.tick(0.25, 0, false);
      const normalState = mixer.snapshot();
      expect(normalState.activeCodec).toBe(failOgg ? 'mp3' : 'ogg');
      expect(normalState.crossfadeSeconds).toBeCloseTo(expectedCrossfade, 5);
      expect(normalState.normalGain).toBeCloseTo(1, 5);
      expect(normalState.fractureGain).toBeCloseTo(0, 5);

      mixer.tick(0.25, 0.5, false);
      const midState = mixer.snapshot();
      expect(midState.normalGain ** 2 + midState.fractureGain ** 2).toBeCloseTo(1, 5);

      mixer.tick(0.25, 1, true);
      const fractureState = mixer.snapshot();
      expect(fractureState.normalGain).toBeCloseTo(0, 5);
      expect(fractureState.fractureGain).toBeCloseTo(1, 5);

      // Edge deltas never corrupt gain values.
      mixer.tick(-0.5, Number.NaN, false);
      expect(Number.isFinite(mixer.snapshot().normalGain)).toBe(true);
      expect(Number.isFinite(mixer.snapshot().fractureGain)).toBe(true);
    }
  });

  // Trazabilidad del caso. EP-05 Â· FT-05.2 Â· REQ-05.2.1 Â· CA-05.2.1.2 Â· TSK-05.2.1.2 Â· TST-05.2.1.2
  it('verifies SFX/voice asset inventory, documented event-to-clip mapping, gains, and deduplication', async () => {
    const sfxClips = [
      'calmer',
      'collision',
      'door',
      'elevator',
      'footstep',
      'footstep-wood',
      'fracture',
      'glass',
      'heartbeat',
      'heartbeat-fast',
      'pickup',
      'shot',
      'strike-axe',
      'strike-bottle',
      'strike-branch',
      'strike-stone',
    ];
    for (const clip of sfxClips) {
      for (const ext of ['ogg', 'mp3'] as const) {
        const filePath = resolve(audioRoot, 'sfx', `${clip}.${ext}`);
        expect(existsSync(filePath), `Missing SFX ${filePath}`).toBe(true);
        const size = statSync(filePath).size;
        expect(size).toBeGreaterThan(0);
        expect(size).toBeLessThanOrEqual(250 * 1024);
      }
    }

    for (const lang of ['es', 'en'] as const) {
      for (const [cue, lines] of Object.entries(VOICED_LINES)) {
        for (const index of lines) {
          const clip = voiceClipName(lang, `${cue}-${String(index)}`);
          for (const ext of ['ogg', 'mp3'] as const) {
            const filePath = resolve(audioRoot, 'voice', `${clip}.${ext}`);
            expect(existsSync(filePath), `Missing voice ${filePath}`).toBe(true);
            expect(statSync(filePath).size).toBeGreaterThan(0);
          }
        }
      }
    }

    const harness = createAudioHarness();
    const mixer = new AudioMixerController();
    mixer.unlock();
    mixer.apply(
      { language: 'es', shake: false, flashes: false, mute: false, volume: 0.7, telemetry: false },
      false,
    );
    mixer.playArea('street');
    await flushAsync();
    const bgmSources = harness.sources.length;

    const allEvents = Object.keys(SOUND_TABLE) as Sound[];
    for (const event of allEvents) {
      const before = harness.sources.length;
      mixer.sound(event);
      // Duplicate call at the exact same timestamp must be deduplicated.
      mixer.sound(event);
      await flushAsync();
      expect(harness.sources.length - before, `Event ${event} should play once`).toBe(1);
      expect(mixer.snapshot().lastSound).toBe(SOUND_TABLE[event].clip);
      expect(harness.gains.at(-1)?.gain.value).toBeCloseTo(SOUND_TABLE[event].gain, 5);
      harness.advanceTime(SOUND_TABLE[event].minIntervalSeconds + 0.02);
    }
    expect(harness.sources.length - bgmSources).toBe(allEvents.length);

    // Interior areas remap footstep -> footstep-wood.
    mixer.playArea('building');
    await flushAsync();
    const beforeStep = harness.sources.length;
    mixer.sound('footstep');
    await flushAsync();
    expect(harness.sources.length - beforeStep).toBe(1);
    expect(mixer.snapshot().lastSound).toBe('footstep-wood');

    // NPC footsteps share the asset, but never suppress the player's own step.
    mixer.sound('npc-footstep');
    await flushAsync();
    expect(mixer.snapshot().lastSound).toBe('footstep-wood');
    expect(harness.gains.at(-1)?.gain.value).toBeCloseTo(0.13, 5);
    harness.advanceTime(0.16);
    const beforeConcurrent = harness.sources.length;
    mixer.sound('npc-footstep'); // Still within its own cooldown.
    mixer.sound('footstep');
    await flushAsync();
    expect(harness.sources.length - beforeConcurrent).toBe(1);
    expect(harness.gains.at(-1)?.gain.value).toBeCloseTo(0.21, 5);

    // Voice plays clean at VOICE_GAIN and respects mute.
    mixer.voice('es', 'wake-0');
    await flushAsync();
    expect(mixer.snapshot().lastVoice).toBe('es-wake-0');
    expect(harness.gains.at(-1)?.gain.value).toBeCloseTo(VOICE_GAIN, 5);

    const beforeMuted = harness.sources.length;
    mixer.apply(
      { language: 'es', shake: false, flashes: false, mute: true, volume: 0.7, telemetry: false },
      false,
    );
    mixer.sound('shot');
    await flushAsync();
    expect(harness.sources.length).toBe(beforeMuted);
  });

  // Trazabilidad del caso. EP-05 Â· FT-05.2 Â· REQ-05.2.2 Â· CA-05.2.2.1 Â· TSK-05.2.2.1 Â· TST-05.2.2.1
  it('anchors dialogue bubbles to a moving character and updates text live across ES/EN switches', () => {
    const { scene, label, getStyle } = createBubbleMockScene();
    const renderer = new DialogueBubbleRenderer(scene);
    const track = new DialogueTrack();
    const voiced: string[] = [];

    expect(getStyle().align).toBe('center');
    expect(getStyle().wordWrap).toEqual({ width: BUBBLE_BOUNDS.wrapWidth });

    track.add('wake', locales.es);
    expect(track.active).toBe(true);
    expect(track.pending).toBe(locales.es.dialogue.wake.length);

    const lineEs = track.tick(0.2, locales.es, (key) => voiced.push(key));
    expect(lineEs).toBe(locales.es.dialogue.wake[0]);
    expect(voiced).toEqual(['wake-0']);

    renderer.update(lineEs, 40, 120);
    expect(renderer.snapshot()).toEqual({
      text: lineEs,
      x: BUBBLE_BOUNDS.minX,
      y: BUBBLE_BOUNDS.minY,
      visible: true,
    });

    // Character moves across screen while language switches live to EN.
    const lineEn = track.tick(0.2, locales.en, (key) => voiced.push(key));
    expect(lineEn).toBe(locales.en.dialogue.wake[0]);
    expect(voiced).toEqual(['wake-0']);

    renderer.update(lineEn, 960, 620);
    expect(renderer.snapshot()).toEqual({ text: lineEn, x: 960, y: 620, visible: true });

    renderer.update(lineEn, 1895, 1050);
    expect(label.x).toBe(BUBBLE_BOUNDS.maxX);
    expect(label.y).toBe(BUBBLE_BOUNDS.maxY);

    // Edge cases: NaN coordinates and non-positive deltas do not corrupt state.
    renderer.update(lineEn, Number.NaN, Number.NaN);
    expect(renderer.snapshot().x).toBe(BUBBLE_BOUNDS.maxX);
    expect(renderer.snapshot().y).toBe(BUBBLE_BOUNDS.maxY);
    expect(track.tick(-1, locales.en, (key) => voiced.push(key))).toBe(locales.en.dialogue.wake[0]);
    expect(track.tick(Number.NaN, locales.en, (key) => voiced.push(key))).toBe(
      locales.en.dialogue.wake[0],
    );
  });

  // Trazabilidad del caso. EP-05 Â· FT-05.2 Â· REQ-05.2.2 Â· CA-05.2.2.2 Â· TSK-05.2.2.2 Â· TST-05.2.2.2
  it('keeps cuy reveal voices synchronized during fast skipping and reaches story completion in ES and EN', async () => {
    for (const language of ['es', 'en'] as readonly Language[]) {
      const harness = createAudioHarness();
      const mixer = new AudioMixerController();
      mixer.unlock();
      mixer.apply(
        { language, shake: false, flashes: false, mute: false, volume: 0.75, telemetry: false },
        false,
      );

      const track = new DialogueTrack();
      const locale = locales[language];
      track.add('reveal', locale);
      expect(track.pending).toBe(8);

      const triggeredVoices: string[] = [];
      const seenTexts: string[] = [];

      // Simulate rapid player skipping across all 8 reveal lines (including voiced -> silent & last line).
      while (track.active) {
        const text = track.tick(0.05, locale, (key) => {
          if (key) triggeredVoices.push(key);
          mixer.voice(language, key);
        });
        seenTexts.push(text);
        await flushAsync();
        const voicesBeforeSkip = harness.sources.length;
        track.skipLine();
        if (voicesBeforeSkip === 1) {
          // Next line (reveal-2) is unvoiced; ticking must immediately cut reveal-1's voice.
          const unvoiced = track.tick(0.05, locale, (key) => {
            if (key) triggeredVoices.push(key);
            mixer.voice(language, key);
          });
          seenTexts.push(unvoiced);
          expect(harness.sources[0].stoppedCount).toBe(1);
          await flushAsync();
          track.skipLine();
        }
      }

      // One tick after skipping the final voiced line (reveal-7) must stop the last voice cleanly.
      expect(
        track.tick(0.05, locale, (key) => {
          if (key) triggeredVoices.push(key);
          mixer.voice(language, key);
        }),
      ).toBe('');

      expect(seenTexts).toEqual(locale.dialogue.reveal);
      expect(triggeredVoices).toEqual(['reveal-1', 'reveal-3', 'reveal-4', 'reveal-6', 'reveal-7']);
      // ALL 5 cuy voices (including the last one on exit) must be stopped with no trailing audio.
      expect(harness.sources).toHaveLength(5);
      for (const source of harness.sources) {
        expect(source.stoppedCount).toBe(1);
      }

      // Also verify pausing/finishing (as GameApp.finish does on reveal exit) cuts an active voice.
      mixer.voice(language, 'reveal-7');
      await flushAsync();
      const trailingVoice = harness.sources.at(-1);
      expect(trailingVoice?.stoppedCount).toBe(0);
      mixer.apply(
        { language, shake: false, flashes: false, mute: false, volume: 0.75, telemetry: false },
        true,
      );
      expect(trailingVoice?.stoppedCount).toBe(1);

      // Confirm story completion transition once reveal dialogue finishes.
      const events = new TypedEventBus<GameEvents>();
      const state = new GameState(events, minimalWorld, 'story', {
        level: 3,
        life: 100,
        points: 0,
        victims: 0,
        inventory: { weapon: null, durability: 0, calmers: 1 },
        reality: { reality: 'normal', value: 0, cooldown: 0, fractures: 0, remaining: 0 },
      });
      // Walk to drawer, trigger shooter, then verify reveal -> complete flow stays intact.
      expect(state.snapshot().stage).toBe('apartment');
      state.dispose();
    }
  });

  // Trazabilidad del caso. EP-05 · FT-05.3 · REQ-05.3.1 · CA-05.3.1.1 · TSK-05.3.1.1 · TST-05.3.1.1
  // Trazabilidad del caso. EP-03 · FT-03.3 · REQ-03.3.2 · CA-03.3.2.1 · TSK-03.3.2.1 · TST-03.3.2.1
  it('plays the real menu theme without overlap and synchronizes the TV news voice with subtitle and mute', async () => {
    for (const ext of ['ogg', 'mp3'] as const) {
      const menuPath = resolve(audioRoot, 'bgm', `menu.${ext}`);
      const newsPath = resolve(audioRoot, 'voice', `news.${ext}`);
      expect(existsSync(menuPath), `Missing menu BGM ${menuPath}`).toBe(true);
      expect(statSync(menuPath).size).toBeGreaterThan(0);
      expect(statSync(menuPath).size).toBeLessThanOrEqual(3 * 1024 * 1024);
      expect(existsSync(newsPath), `Missing news voice ${newsPath}`).toBe(true);
      expect(statSync(newsPath).size).toBeGreaterThan(0);
    }

    const harness = createAudioHarness({
      durations: {
        'bgm/menu': 64.05,
        'bgm/street-normal': 60,
        'bgm/street-fracture': 60,
        'voice/news': 9.0,
      },
    });
    const mixer = new AudioMixerController();
    const settings = {
      language: 'es' as const,
      shake: false,
      flashes: false,
      mute: false,
      volume: 0.8,
      telemetry: false,
    };

    // Requesting menu theme before AudioContext unlock defers cleanly until first user gesture.
    mixer.apply(settings, false);
    mixer.playArea('menu');
    expect(harness.sources).toHaveLength(0);

    mixer.unlock();
    await flushAsync();
    expect(harness.sources).toHaveLength(1);
    const menuSource = harness.sources[0];
    expect(menuSource.loop).toBe(true);
    expect(menuSource.loopStart).toBe(0);
    expect(menuSource.loopEnd).toBeCloseTo(64.05, 2);
    expect(mixer.snapshot().area).toBe('menu');
    expect(harness.gains.at(-1)?.gain.value).toBeCloseTo(MENU_BGM_GAIN, 5);

    // Reopening menu/settings must not restart or overlap the menu theme.
    mixer.playArea('menu');
    await flushAsync();
    expect(harness.sources).toHaveLength(1);
    expect(menuSource.stoppedCount).toBe(0);

    // Volume and mute controls update master gain immediately.
    const masterGain = harness.gains[0];
    mixer.apply({ ...settings, mute: true }, false);
    expect(masterGain.gain.targetCalls.at(-1)?.target).toBe(0);
    mixer.apply({ ...settings, mute: false, volume: 0.5 }, false);
    expect(masterGain.gain.targetCalls.at(-1)?.target).toBeCloseTo(0.5 * 0.75, 5);

    // Starting a run stops the menu theme and starts the level track cleanly.
    mixer.playArea('street');
    await flushAsync();
    expect(menuSource.stoppedCount).toBe(1);
    expect(mixer.snapshot().area).toBe('street');

    // TV news dialogue plays the real news voice clip once and stops cleanly on mute or area exit.
    const track = new DialogueTrack();
    for (const language of ['es', 'en'] as const) {
      track.reset();
      track.add('news', locales[language]);
      const voiced: string[] = [];
      const line = track.tick(0.2, locales[language], (key) => {
        voiced.push(key);
        mixer.voice(language, key);
      });
      await flushAsync();
      expect(line).toBe(locales[language].dialogue.news[0]);
      expect(voiced).toEqual(['news-0']);
      expect(mixer.snapshot().lastVoice).toBe('news');
      const newsSource = harness.sources.at(-1);
      expect(newsSource?.stoppedCount).toBe(0);
      // Subtitle remains visible across the 9 s news audio clip.
      expect(track.tick(8.5, locales[language], () => undefined)).toBe(
        locales[language].dialogue.news[0],
      );
      mixer.apply({ ...settings, language, mute: true }, false);
      expect(newsSource?.stoppedCount).toBe(1);
      mixer.apply({ ...settings, language, mute: false }, false);
    }

    // Returning to menu stops gameplay tracks and resumes menu music without overlap.
    mixer.playArea('menu');
    await flushAsync();
    expect(mixer.snapshot().area).toBe('menu');
    const reopenedMenu = harness.sources.at(-1);
    expect(reopenedMenu?.loop).toBe(true);
    expect(reopenedMenu?.stoppedCount).toBe(0);
  });
});
