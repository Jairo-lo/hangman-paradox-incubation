import { WIDTH } from './LaneConstants';

export const APARTMENT_NORMAL_LAYOUT = {
  scaleX: 1,
  scaleY: 0.78,
  y: 225,
  playerScale: 1.35,
  ceilingColor: 0x1e062f,
  floorColor: 0x1b0055,
  wallBottomY: Math.round(225 + 690 * 0.78),
  rugCenterY: Math.round(225 + 830 * 0.78),
} as const;

export const APARTMENT_PSYCHOSIS_LAYOUT = {
  sourceWidth: 3840,
  sourceHeight: 1080,
  scale: 0.56,
  x: WIDTH - 3840 * 0.56,
  y: 210,
  windowBottomY: Math.round(210 + 372 * 0.56),
  cuyBounds: {
    left: Math.round(WIDTH - 3840 * 0.56 + 3300 * 0.56),
    right: Math.round(WIDTH - 3840 * 0.56 + 3796 * 0.56),
    top: Math.round(210 + 350 * 0.56),
    bottom: Math.round(210 + 790 * 0.56),
  },
} as const;

export const SHOOTER_DIALOGUE_POS = {
  x: WIDTH / 2,
  y: 620,
} as const;
