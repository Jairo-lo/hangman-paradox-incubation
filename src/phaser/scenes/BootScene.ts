import Phaser from 'phaser';
import type { Lane } from '../../domain/state/LaneMovementLogic';
import type { Area, MarkerKind, WorldStage } from '../../domain/state/World';
import type { GameApp } from '../GameApp';

const names: readonly WorldStage[] = ['street', 'building', 'apartment', 'survivor'];

interface Property {
  name: string;
  value: number | boolean;
}
interface MapData {
  data: {
    properties: Property[];
    layers: { objects: { id: number; x: number; type: MarkerKind; properties: Property[] }[] }[];
  };
}

function property(properties: Property[], key: string): number | boolean | undefined {
  return properties.find((item) => item.name === key)?.value;
}

function readMap(raw: MapData): Area {
  return {
    length: Number(property(raw.data.properties, 'length')),
    floors: Number(property(raw.data.properties, 'floors')),
    markers: raw.data.layers[0].objects.map((obj) => ({
      id: obj.id,
      x: obj.x,
      kind: obj.type,
      lane: Number(property(obj.properties, 'lane')) as Lane,
      floor: Number(property(obj.properties, 'floor')),
      label: Number(property(obj.properties, 'label')),
      available: property(obj.properties, 'available') === true,
    })),
  };
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    const assets = new URL('assets/', document.baseURI).href;
    const sprites = assets + 'sprites/';
    for (const name of names)
      this.load.tilemapTiledJSON(name, assets + 'tilemaps/' + name + '.json');
    for (const area of ['street', 'building', 'apartment']) {
      for (const reality of ['n', 'f']) {
        for (let i = 0; i < 4; i++) {
          const key = area + '-' + reality + '-' + String(i);
          this.load.image(key, sprites + key + '.png');
        }
      }
    }
    this.load.atlas('characters', sprites + 'characters.png', sprites + 'characters.json');
    for (const key of [
      'cuy',
      'reticle',
      'reticle-hit',
      'bottle',
      'branch',
      'stone',
      'axe',
      'calmer',
      'pistol',
      'elevator-closed',
      'elevator-ajar',
      'elevator-open',
      'building-door-closed',
      'building-door-open',
      'police-idle',
      'police-step',
      'tv-store-1',
      'tv-store-2',
      'tv-store-3',
      'apartment-psychosis',
    ]) {
      this.load.image(key, sprites + key + '.png');
    }
    const app = this.registry.get('app') as GameApp;
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      app.loadingProgressChanged(progress);
    });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      app.loadingFailed();
    });
  }

  create(): void {
    const app = this.registry.get('app') as GameApp;
    const cache = this.cache.tilemap;
    app.world = {
      street: readMap(cache.get('street') as MapData),
      building: readMap(cache.get('building') as MapData),
      apartment: readMap(cache.get('apartment') as MapData),
      survivor: readMap(cache.get('survivor') as MapData),
    };
    for (const key of [
      'idle',
      'walk_forward',
      'walk_backward',
      'run',
      'switch_lane',
      'attack_melee',
      'throw_stone',
      'hurt',
      'death',
    ]) {
      this.anims.create({
        key,
        frames: this.anims.generateFrameNames('characters', {
          prefix: key + '-',
          start: 0,
          end: 3,
        }),
        frameRate: key === 'run' ? 10 : 8,
        repeat: ['attack_melee', 'throw_stone', 'hurt', 'death'].includes(key) ? 0 : -1,
      });
    }
    app.readyToStart();
    this.scene.stop();
  }
}
