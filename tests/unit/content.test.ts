import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import Ajv from 'ajv';
import es from '../../public/assets/locales/es.json';
import en from '../../public/assets/locales/en.json';
import { flattenLocaleKeys } from '../../src/phaser/systems/i18n';
import balance from '../../src/domain/config/balance.json';
import localesSchema from '../../specs/schemas/locales.schema.json';
import balanceSchema from '../../specs/schemas/balance.schema.json';
import street from '../../public/assets/tilemaps/street.json';
import building from '../../public/assets/tilemaps/building.json';
import apartment from '../../public/assets/tilemaps/apartment.json';
import survivor from '../../public/assets/tilemaps/survivor.json';
import characters from '../../public/assets/sprites/characters.json';

function fileBytes(relativePath: string): Buffer {
  return readFileSync(new URL(relativePath, import.meta.url));
}

function pngSize(relativePath: string): { width: number; height: number } {
  const png = fileBytes(relativePath);
  expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

describe('creative inputs', () => {
  // Trazabilidad de la suite. REQ-03.2.2 · CA-03.2.2.1 · TSK-03.2.2.1 · TST-03.2.2.1
  // Trazabilidad de la suite. REQ-05.1.1 · CA-05.1.1.1 · TSK-05.1.1.1 · TST-05.1.1.1
  const validator = new Ajv();
  // Trazabilidad del caso. REQ-03.2.2 · CA-03.2.2.1 · TSK-03.2.2.1 · TST-03.2.2.1
  it('enforces the bilingual dictionary and balance schemas', () => {
    const localized = validator.compile(localesSchema);
    expect(localized(es), JSON.stringify(localized.errors)).toBe(true);
    expect(localized(en), JSON.stringify(localized.errors)).toBe(true);
    expect(flattenLocaleKeys(es)).toEqual(flattenLocaleKeys(en));
    const validateBalance = validator.compile(balanceSchema);
    expect(validateBalance(balance), JSON.stringify(validateBalance.errors)).toBe(true);
    expect(balance.movement.walk).toBeLessThan(balance.movement.run);
    expect(balance.instability.recovery).toBeLessThan(balance.instability.threshold);
  });

  // Trazabilidad del caso. REQ-05.1.1 · CA-05.1.1.1 · TSK-05.1.1.1 · TST-05.1.1.1
  it('keeps atlas frames within texture bounds and Tiled map lanes valid', () => {
    for (const atlas of Object.values(characters.frames)) {
      expect(atlas.frame.x + atlas.frame.w).toBeLessThanOrEqual(characters.meta.size.w);
      expect(atlas.frame.y + atlas.frame.h).toBeLessThanOrEqual(characters.meta.size.h);
    }
    for (const map of [street, building, apartment, survivor]) {
      expect(map.layers[0].name).toBe('Gameplay');
      const objects = map.layers[0].objects;
      expect(new Set(objects.map((object) => object.id)).size).toBe(objects.length);
      for (const object of objects) {
        expect([0, 1, 2]).toContain(object.properties.find((item) => item.name === 'lane')?.value);
      }
    }
    expect(building.layers[0].objects.filter((object) => object.type === 'door')).toHaveLength(18);
  });

  // Trazabilidad del caso. REQ-02.2.2 · CA-02.2.2.2 · TSK-02.2.2.2 · TST-02.2.2.2
  it('uses the final pistol and both synchronized reticle states', () => {
    expect(pngSize('../../public/assets/sprites/pistol.png')).toEqual({ width: 116, height: 82 });
    expect(pngSize('../../public/assets/sprites/reticle.png')).toEqual({
      width: 123,
      height: 123,
    });
    expect(pngSize('../../public/assets/sprites/reticle-hit.png')).toEqual({
      width: 123,
      height: 123,
    });
    expect(fileBytes('../../public/assets/sprites/reticle.png')).not.toEqual(
      fileBytes('../../public/assets/sprites/reticle-hit.png'),
    );
  });
});
