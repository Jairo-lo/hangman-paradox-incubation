import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import street from '../../public/assets/tilemaps/street.json';
import building from '../../public/assets/tilemaps/building.json';
import apartment from '../../public/assets/tilemaps/apartment.json';
import survivor from '../../public/assets/tilemaps/survivor.json';
import characters from '../../public/assets/sprites/characters.json';
import { PedestrianEntity } from '../../src/phaser/entities/PedestrianEntity';
import { PursuerEntity } from '../../src/phaser/entities/PursuerEntity';
import { PostFXPipeline } from '../../src/phaser/systems/PostFXPipeline';
import { laneY } from '../../src/phaser/config/LaneConstants';

const spritesRoot = resolve(process.cwd(), 'public/assets/sprites');

interface PngHeader {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  interlace: number;
}

interface DecodedPng extends PngHeader {
  channels: number;
  pixels: Uint8Array;
}

function parsePngHeader(bytes: Buffer): PngHeader {
  expect(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    bitDepth: bytes[24],
    colorType: bytes[25],
    interlace: bytes[28],
  };
}

function readPngHeader(filePath: string): PngHeader {
  const bytes = Buffer.alloc(33);
  const fd = openSync(filePath, 'r');
  try {
    readSync(fd, bytes, 0, 33, 0);
  } finally {
    closeSync(fd);
  }
  return parsePngHeader(bytes);
}

function decodePng(filePath: string, maxRows?: number): DecodedPng {
  const bytes = readFileSync(filePath);
  const header = parsePngHeader(bytes);
  expect(header.bitDepth).toBe(8);
  expect(header.interlace).toBe(0);
  const channels = header.colorType === 6 ? 4 : header.colorType === 2 ? 3 : 0;
  expect(channels).toBeGreaterThan(0);

  const idatChunks: Buffer[] = [];
  let offset = 8;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT') {
      idatChunks.push(bytes.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
    if (type === 'IEND') break;
  }

  const raw = inflateSync(Buffer.concat(idatChunks));
  const stride = header.width * channels;
  const rowsToDecode =
    maxRows === undefined ? header.height : Math.min(header.height, Math.max(0, maxRows));
  const pixels = new Uint8Array(rowsToDecode * stride);

  for (let row = 0; row < rowsToDecode; row += 1) {
    const srcStart = row * (stride + 1) + 1;
    const filter = raw[srcStart - 1];
    const dstStart = row * stride;
    const prevStart = dstStart - stride;

    if (filter === 0) {
      pixels.set(raw.subarray(srcStart, srcStart + stride), dstStart);
    } else if (filter === 1) {
      for (let col = 0; col < channels; col += 1) {
        pixels[dstStart + col] = raw[srcStart + col];
      }
      for (let col = channels; col < stride; col += 1) {
        pixels[dstStart + col] = (raw[srcStart + col] + pixels[dstStart + col - channels]) & 0xff;
      }
    } else if (filter === 2) {
      if (row === 0) {
        pixels.set(raw.subarray(srcStart, srcStart + stride), dstStart);
      } else {
        for (let col = 0; col < stride; col += 1) {
          pixels[dstStart + col] = (raw[srcStart + col] + pixels[prevStart + col]) & 0xff;
        }
      }
    } else if (filter === 3) {
      if (row === 0) {
        for (let col = 0; col < channels; col += 1) {
          pixels[dstStart + col] = raw[srcStart + col];
        }
        for (let col = channels; col < stride; col += 1) {
          pixels[dstStart + col] =
            (raw[srcStart + col] + (pixels[dstStart + col - channels] >> 1)) & 0xff;
        }
      } else {
        for (let col = 0; col < channels; col += 1) {
          pixels[dstStart + col] = (raw[srcStart + col] + (pixels[prevStart + col] >> 1)) & 0xff;
        }
        for (let col = channels; col < stride; col += 1) {
          pixels[dstStart + col] =
            (raw[srcStart + col] +
              ((pixels[dstStart + col - channels] + pixels[prevStart + col]) >> 1)) &
            0xff;
        }
      }
    } else if (filter === 4) {
      if (row === 0) {
        for (let col = 0; col < channels; col += 1) {
          pixels[dstStart + col] = raw[srcStart + col];
        }
        for (let col = channels; col < stride; col += 1) {
          pixels[dstStart + col] = (raw[srcStart + col] + pixels[dstStart + col - channels]) & 0xff;
        }
      } else {
        for (let col = 0; col < channels; col += 1) {
          pixels[dstStart + col] = (raw[srcStart + col] + pixels[prevStart + col]) & 0xff;
        }
        for (let col = channels; col < stride; col += 1) {
          const a = pixels[dstStart + col - channels];
          const b = pixels[prevStart + col];
          const c = pixels[prevStart + col - channels];
          const da = b - c;
          const db = a - c;
          const dc = da + db;
          const pa = (da ^ (da >> 31)) - (da >> 31);
          const pb = (db ^ (db >> 31)) - (db >> 31);
          const pc = (dc ^ (dc >> 31)) - (dc >> 31);
          const notA = ((pb - pa) | (pc - pa)) >> 31;
          const notB = (pc - pb) >> 31;
          const bc = b ^ ((b ^ c) & notB);
          const predictor = a ^ ((a ^ bc) & notA);
          pixels[dstStart + col] = (raw[srcStart + col] + predictor) & 0xff;
        }
      }
    }
  }

  return { ...header, channels, pixels };
}

function measureFrameMetrics(
  png: DecodedPng,
  rect: { x: number; y: number; w: number; h: number },
): { bottomY: number; hasWhiteEye: boolean; hasRedEye: boolean } {
  let bottomY = -1;
  let hasWhiteEye = false;
  let hasRedEye = false;
  for (let localY = 0; localY < rect.h; localY += 1) {
    const py = rect.y + localY;
    for (let localX = 0; localX < rect.w; localX += 1) {
      const px = rect.x + localX;
      const idx = (py * png.width + px) * png.channels;
      const r = png.pixels[idx];
      const g = png.pixels[idx + 1];
      const b = png.pixels[idx + 2];
      const a = png.channels === 4 ? png.pixels[idx + 3] : 255;
      if (a > 0) {
        bottomY = localY + 1;
        if (a > 128 && r >= 240 && g >= 240 && b >= 240) hasWhiteEye = true;
        if (a > 128 && r >= 160 && g <= 65 && b <= 65) hasRedEye = true;
      }
    }
  }
  return { bottomY, hasWhiteEye, hasRedEye };
}

function isPowerOfTwo(value: number): boolean {
  return value > 0 && (value & (value - 1)) === 0;
}

function createRealityMockScene() {
  const shake = vi.fn();
  const veilCalls: { color: number; alpha: number }[] = [];
  const edgeCalls: { color: number; alpha: number }[] = [];
  const fleckCalls: { color: number; alpha: number }[] = [];

  const rectangle = {
    setDepth: vi.fn().mockReturnThis(),
    setFillStyle: vi.fn((color: number, alpha: number) => {
      veilCalls.push({ color, alpha });
      return rectangle;
    }),
  };

  let graphicsIndex = 0;
  const createGraphics = () => {
    const bucket = graphicsIndex === 0 ? edgeCalls : fleckCalls;
    graphicsIndex += 1;
    const gfx = {
      setDepth: vi.fn().mockReturnThis(),
      clear: vi.fn().mockReturnThis(),
      fillStyle: vi.fn((color: number, alpha: number) => {
        bucket.push({ color, alpha });
        return gfx;
      }),
      fillRect: vi.fn().mockReturnThis(),
    };
    return gfx;
  };

  const sprites: {
    frame: string;
    x: number;
    y: number;
    originX: number;
    originY: number;
    visible: boolean;
    setOrigin: (x: number, y: number) => unknown;
    setFrame: (frame: string) => unknown;
    setPosition: (x: number, y: number) => unknown;
    setDepth: () => unknown;
    setFlipX: () => unknown;
    setAngle: () => unknown;
    setAlpha: () => unknown;
    setVisible: (visible: boolean) => unknown;
    destroy: () => void;
  }[] = [];

  const scene = {
    add: {
      rectangle: vi.fn(() => rectangle),
      graphics: vi.fn(() => createGraphics()),
      sprite: vi.fn((x: number, y: number, _texture: string, frame: string) => {
        const sprite = {
          frame,
          x,
          y,
          originX: 0.5,
          originY: 0.5,
          visible: true,
          setOrigin(ox: number, oy: number) {
            this.originX = ox;
            this.originY = oy;
            return this;
          },
          setFrame(nextFrame: string) {
            this.frame = nextFrame;
            return this;
          },
          height: 208,
          setTexture(texture: string, nextFrame?: string) {
            this.frame = nextFrame ?? texture;
            return this;
          },
          setScale() {
            return this;
          },
          setPosition(nx: number, ny: number) {
            this.x = nx;
            this.y = ny;
            return this;
          },
          setDepth() {
            return this;
          },
          setFlipX() {
            return this;
          },
          setAngle() {
            return this;
          },
          setAlpha() {
            return this;
          },
          setVisible(visible: boolean) {
            this.visible = visible;
            return this;
          },
          destroy: vi.fn(),
        };
        sprites.push(sprite);
        return sprite;
      }),
    },
    cameras: { main: { shake } },
  } as unknown as Phaser.Scene;

  return { scene, shake, veilCalls, edgeCalls, fleckCalls, sprites };
}

describe('reality assets, Tiled maps, and PostFX calibration (EP-05 / FT-05.1)', () => {
  // Trazabilidad de la suite. EP-05 · FT-05.1 · REQ-05.1.1 · CA-05.1.1.1 · TSK-05.1.1.1 · TST-05.1.1.1
  // Trazabilidad de la suite. EP-05 · FT-05.1 · REQ-05.1.1 · CA-05.1.1.2 · TSK-05.1.1.2 · TST-05.1.1.2
  // Trazabilidad de la suite. EP-05 · FT-05.1 · REQ-05.1.2 · CA-05.1.2.1 · TSK-05.1.2.1 · TST-05.1.2.1
  // Trazabilidad de la suite. EP-05 · FT-05.1 · REQ-05.1.2 · CA-05.1.2.2 · TSK-05.1.2.2 · TST-05.1.2.2

  // Trazabilidad del caso. EP-05 · FT-05.1 · REQ-05.1.1 · CA-05.1.1.1 · TSK-05.1.1.1 · TST-05.1.1.1
  it('validates atlas geometry, non-overlapping frames, and Tiled map reachability', () => {
    expect(isPowerOfTwo(characters.meta.size.w)).toBe(true);
    expect(isPowerOfTwo(characters.meta.size.h)).toBe(true);
    expect(characters.meta.size.w).toBeLessThanOrEqual(2048);
    expect(characters.meta.size.h).toBeLessThanOrEqual(2048);

    const standardCycles = [
      'idle',
      'walk_forward',
      'walk_backward',
      'run',
      'switch_lane',
      'attack_melee',
      'throw_stone',
      'hurt',
      'death',
      'pedestrian',
      'white',
      'red',
      'shadow',
    ] as const;
    const policeCycle = ['police'] as const;
    const frames = characters.frames as Record<
      string,
      { frame: { x: number; y: number; w: number; h: number } }
    >;

    for (const cycle of standardCycles) {
      for (let i = 0; i < 4; i += 1) {
        const entry = frames[`${cycle}-${String(i)}`];
        expect(entry, `Missing frame ${cycle}-${String(i)}`).toBeDefined();
        expect(entry.frame.w).toBe(192);
        expect(entry.frame.h).toBe(256);
      }
    }
    for (const cycle of policeCycle) {
      for (let i = 0; i < 4; i += 1) {
        const entry = frames[`${cycle}-${String(i)}`];
        expect(entry, `Missing frame ${cycle}-${String(i)}`).toBeDefined();
        expect(entry.frame.w).toBe(144);
        expect(entry.frame.h).toBe(208);
      }
    }

    const entries = Object.entries(frames);
    for (let i = 0; i < entries.length; i += 1) {
      const [nameA, { frame: a }] = entries[i];
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.y).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w).toBeLessThanOrEqual(characters.meta.size.w);
      expect(a.y + a.h).toBeLessThanOrEqual(characters.meta.size.h);
      for (let j = i + 1; j < entries.length; j += 1) {
        const [nameB, { frame: b }] = entries[j];
        const overlaps = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        expect(overlaps, `Overlapping atlas frames ${nameA} and ${nameB}`).toBe(false);
      }
    }

    const maps = [
      { name: 'street', data: street },
      { name: 'building', data: building },
      { name: 'apartment', data: apartment },
      { name: 'survivor', data: survivor },
    ];
    for (const { name, data } of maps) {
      const length = Number(data.properties.find((prop) => prop.name === 'length')?.value);
      const floors = Number(data.properties.find((prop) => prop.name === 'floors')?.value);
      expect(length, `${name} length`).toBeGreaterThanOrEqual(1920);
      expect(floors, `${name} floors`).toBeGreaterThanOrEqual(1);
      expect(data.layers[0].name).toBe('Gameplay');

      const objects = data.layers[0].objects;
      expect(new Set(objects.map((obj) => obj.id)).size).toBe(objects.length);
      for (const obj of objects) {
        const lane = Number(obj.properties.find((prop) => prop.name === 'lane')?.value);
        const floor = Number(obj.properties.find((prop) => prop.name === 'floor')?.value);
        expect([0, 1, 2]).toContain(lane);
        expect(floor).toBeGreaterThanOrEqual(0);
        expect(floor).toBeLessThan(floors);
        expect(obj.y).toBe(750 + lane * 120);
        expect(obj.x).toBeGreaterThanOrEqual(100);
        expect(obj.x).toBeLessThanOrEqual(length - 90);
      }
    }

    const buildingObjects = building.layers[0].objects;
    for (const floorIndex of [0, 1, 2]) {
      const onFloor = buildingObjects.filter(
        (obj) => obj.properties.find((prop) => prop.name === 'floor')?.value === floorIndex,
      );
      expect(onFloor.filter((obj) => obj.type === 'door')).toHaveLength(6);
      expect(onFloor.filter((obj) => obj.type === 'elevator')).toHaveLength(1);
      if (floorIndex < 2) {
        expect(onFloor.filter((obj) => obj.type === 'stairs')).toHaveLength(1);
      } else {
        expect(onFloor.filter((obj) => obj.type === 'exit')).toHaveLength(1);
      }
    }
    expect(street.layers[0].objects.some((obj) => obj.type === 'exit')).toBe(true);
    expect(apartment.layers[0].objects.some((obj) => obj.type === 'drawer')).toBe(true);
  });

  // Trazabilidad del caso. EP-05 · FT-05.1 · REQ-05.1.1 · CA-05.1.1.2 · TSK-05.1.1.2 · TST-05.1.1.2
  it('resolves all parallax and character assets and aligns Normal/Fracture foot anchors within 1 px', () => {
    for (const area of ['street', 'building', 'apartment']) {
      for (let layer = 0; layer < 4; layer += 1) {
        const normalPath = resolve(spritesRoot, `${area}-n-${String(layer)}.png`);
        const fracturePath = resolve(spritesRoot, `${area}-f-${String(layer)}.png`);
        expect(existsSync(normalPath), `Missing parallax ${normalPath}`).toBe(true);
        expect(existsSync(fracturePath), `Missing parallax ${fracturePath}`).toBe(true);
        const normalHeader = readPngHeader(normalPath);
        const fractureHeader = readPngHeader(fracturePath);
        for (const header of [normalHeader, fractureHeader]) {
          expect(header.width).toBeGreaterThanOrEqual(1920);
          expect(header.width).toBeLessThanOrEqual(16384);
          expect(header.width % 1920).toBe(0);
          expect(header.height).toBe(1080);
        }
        expect(normalHeader.width).toBe(fractureHeader.width);
      }
    }

    const cuyHeader = readPngHeader(resolve(spritesRoot, 'cuy.png'));
    expect(cuyHeader.width).toBe(256);
    expect(cuyHeader.height).toBe(256);

    const coverHeader = readPngHeader(resolve(spritesRoot, 'cover.png'));
    expect(coverHeader.width).toBe(1920);
    expect(coverHeader.height).toBe(1080);

    const frames = characters.frames as Record<
      string,
      { frame: { x: number; y: number; w: number; h: number } }
    >;
    const checkedPrefixes = ['pedestrian', 'white', 'red', 'police', 'shadow'] as const;
    let maxCheckedRow = 0;
    for (const prefix of checkedPrefixes) {
      for (let i = 0; i < 4; i += 1) {
        const rect = frames[`${prefix}-${String(i)}`].frame;
        maxCheckedRow = Math.max(maxCheckedRow, rect.y + rect.h);
      }
    }

    const atlasPng = decodePng(resolve(spritesRoot, characters.meta.image), maxCheckedRow);
    expect(atlasPng.width).toBe(characters.meta.size.w);
    expect(atlasPng.height).toBe(characters.meta.size.h);
    expect(atlasPng.channels).toBe(4);

    for (let i = 0; i < 4; i += 1) {
      const pedestrian = measureFrameMetrics(atlasPng, frames[`pedestrian-${String(i)}`].frame);
      const white = measureFrameMetrics(atlasPng, frames[`white-${String(i)}`].frame);
      const red = measureFrameMetrics(atlasPng, frames[`red-${String(i)}`].frame);
      expect(pedestrian.bottomY).toBeGreaterThan(0);
      expect(Math.abs(pedestrian.bottomY - white.bottomY)).toBeLessThanOrEqual(1);
      expect(Math.abs(pedestrian.bottomY - red.bottomY)).toBeLessThanOrEqual(1);
      expect(white.hasWhiteEye).toBe(true);
      expect(red.hasRedEye).toBe(true);

      const policeFrame = frames[`police-${String(i)}`].frame;
      const shadowFrame = frames[`shadow-${String(i)}`].frame;
      const police = measureFrameMetrics(atlasPng, policeFrame);
      const shadow = measureFrameMetrics(atlasPng, shadowFrame);
      expect(police.bottomY).toBeGreaterThan(0);
      const policeFootOffset = police.bottomY - policeFrame.h * 0.96;
      const shadowFootOffset = shadow.bottomY - shadowFrame.h * 0.96;
      expect(Math.abs(policeFootOffset - shadowFootOffset)).toBeLessThanOrEqual(1);
      expect(shadow.hasRedEye).toBe(true);
    }
  });

  // Trazabilidad del caso. EP-05 · FT-05.1 · REQ-05.1.2 · CA-05.1.2.1 · TSK-05.1.2.1 · TST-05.1.2.1
  it('keeps entity anchors fixed while switching Normal/Fracture frames and updating all PostFX filters', () => {
    const { scene, shake, veilCalls, edgeCalls, fleckCalls, sprites } = createRealityMockScene();
    const fx = new PostFXPipeline(scene);
    const civilian = new PedestrianEntity(scene);
    const threat = new PedestrianEntity(scene);
    const pursuer = new PursuerEntity(scene);

    const civilianActor = {
      id: 1,
      kind: 'civilian' as const,
      x: 640,
      lane: 1 as const,
      velocity: -60,
      hp: 1,
      struck: false,
      touched: false,
      scored: false,
    };
    const threatActor = {
      id: 2,
      kind: 'imagined' as const,
      x: 880,
      lane: 2 as const,
      velocity: -80,
      hp: 1,
      struck: false,
      touched: false,
      scored: false,
    };
    const pursuerState = { x: 420, lane: 1 as const, tracking: true };

    civilian.update(civilianActor, 100, false, 0);
    threat.update(threatActor, 100, false, 0);
    pursuer.update(pursuerState, 100, false, 0, 700);
    fx.render(false, 0.2, false, false);

    const normalCoords = sprites.map((sprite) => ({
      x: sprite.x,
      y: sprite.y,
      originX: sprite.originX,
      originY: sprite.originY,
    }));
    expect(sprites[0].frame).toBe('pedestrian-1');
    expect(sprites[1].frame).toBe('red-2');
    expect(sprites[2].frame).toBe('police-idle');
    pursuer.update(pursuerState, 100, false, 0.125, 700);
    expect(sprites[2].frame).toBe('police-step');
    expect(normalCoords[0]).toEqual({ x: 540, y: laneY(1), originX: 0.5, originY: 0.96 });
    expect(normalCoords[2]).toEqual({ x: 320, y: laneY(1), originX: 0.5, originY: 0.96 });

    const normalFx = fx.snapshot();
    expect(normalFx.strength).toBe(0);
    expect(normalFx.veilAlpha).toBe(0);
    expect(normalFx.leftFleckAlpha).toBe(0);
    expect(normalFx.rightFleckAlpha).toBe(0);
    expect(normalFx.edgeAlpha).toBeCloseTo(0.28, 5);
    expect(shake).not.toHaveBeenCalled();

    civilian.update(civilianActor, 100, true, 0);
    threat.update(threatActor, 100, true, 0);
    pursuer.update(pursuerState, 100, true, 0, 700);
    const fractureStrength = fx.render(true, 1, false, false);

    expect(sprites[0].frame).toBe('white-1');
    expect(sprites[1].frame).toBe('red-2');
    expect(sprites[2].frame).toBe('shadow-0');
    expect(
      sprites.map((sprite) => ({
        x: sprite.x,
        y: sprite.y,
        originX: sprite.originX,
        originY: sprite.originY,
      })),
    ).toEqual(normalCoords);

    const fractureFx = fx.snapshot();
    expect(fractureStrength).toBe(1);
    expect(shake).toHaveBeenCalledTimes(1);
    expect(fractureFx.veilAlpha).toBeGreaterThan(0);
    expect(fractureFx.veilAlpha).toBeLessThanOrEqual(0.12);
    expect(fractureFx.edgeAlpha).toBeGreaterThan(normalFx.edgeAlpha);
    expect(fractureFx.leftFleckAlpha).toBeGreaterThan(0);
    expect(fractureFx.rightFleckAlpha).toBeGreaterThan(0);
    expect(veilCalls.at(-1)?.alpha).toBeCloseTo(fractureFx.veilAlpha, 5);
    expect(edgeCalls.at(-1)?.alpha).toBeCloseTo(fractureFx.edgeAlpha, 5);
    expect(fleckCalls.at(-2)?.alpha).toBeCloseTo(fractureFx.leftFleckAlpha, 5);
    expect(fleckCalls.at(-1)?.alpha).toBeCloseTo(fractureFx.rightFleckAlpha, 5);
  });

  // Trazabilidad del caso. EP-05 · FT-05.1 · REQ-05.1.2 · CA-05.1.2.2 · TSK-05.1.2.2 · TST-05.1.2.2
  it('reduces flashes and camera shake across Fracture entry/exit while keeping readable contrast', () => {
    const standardEnv = createRealityMockScene();
    const reducedEnv = createRealityMockScene();
    const standardFx = new PostFXPipeline(standardEnv.scene);
    const reducedFx = new PostFXPipeline(reducedEnv.scene);

    const standardStep = standardFx.render(true, 0.1, false, false);
    const reducedStep = reducedFx.render(true, 0.1, true, true);
    expect(standardEnv.shake).toHaveBeenCalledTimes(1);
    expect(reducedEnv.shake).not.toHaveBeenCalled();
    expect(reducedStep).toBeLessThan(standardStep);

    standardFx.render(true, 1, false, false);
    reducedFx.render(true, 1, true, true);
    const standardPeak = standardFx.snapshot();
    const reducedPeak = reducedFx.snapshot();

    expect(reducedPeak.strength).toBe(1);
    expect(reducedPeak.veilAlpha).toBeGreaterThan(0);
    expect(reducedPeak.veilAlpha).toBeLessThan(standardPeak.veilAlpha);
    expect(reducedPeak.edgeAlpha).toBeGreaterThan(0.28);
    expect(reducedPeak.edgeAlpha).toBeLessThan(standardPeak.edgeAlpha);
    expect(reducedPeak.leftFleckAlpha).toBeGreaterThan(0);
    expect(reducedPeak.leftFleckAlpha).toBeLessThan(standardPeak.leftFleckAlpha);
    expect(reducedPeak.rightFleckAlpha).toBeGreaterThan(0);
    expect(reducedPeak.rightFleckAlpha).toBeLessThan(standardPeak.rightFleckAlpha);

    const reducedExit = reducedFx.render(false, 0.1, true, true);
    expect(reducedEnv.shake).not.toHaveBeenCalled();
    expect(reducedExit).toBeLessThan(1);
    expect(reducedExit).toBeGreaterThan(0);

    // Edge cases: non-positive or non-finite deltas must never corrupt strength or filter alphas.
    const frozen = reducedFx.render(false, 0, true, true);
    expect(frozen).toBe(reducedExit);
    expect(reducedFx.render(false, -0.5, true, true)).toBe(reducedExit);
    expect(reducedFx.render(true, Number.NaN, true, true)).toBe(reducedExit);
    expect(reducedFx.render(false, 10, true, true)).toBe(0);
    expect(reducedFx.snapshot().veilAlpha).toBe(0);
  });
});
