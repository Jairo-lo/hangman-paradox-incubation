import { WIDTH } from './LaneConstants';

export const APARTMENT_PSYCHOSIS_LAYOUT = {
  sourceWidth: 3840,
  sourceHeight: 1080,
  scale: 0.56,
  x: WIDTH - 3840 * 0.56,
  y: 140,
  windowBottomY: Math.round(140 + 372 * 0.56),
  cuyBounds: {
    left: Math.round(WIDTH - 3840 * 0.56 + 3300 * 0.56),
    right: Math.round(WIDTH - 3840 * 0.56 + 3796 * 0.56),
    top: Math.round(140 + 350 * 0.56),
    bottom: Math.round(140 + 790 * 0.56),
  },
} as const;

export const SHOOTER_DIALOGUE_POS = {
  x: WIDTH / 2,
  y: 560,
} as const;
