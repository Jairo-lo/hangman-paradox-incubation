import Phaser from 'phaser';
import { HEIGHT, WIDTH } from './LaneConstants';
import { BootScene } from '../scenes/BootScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import {
  Level1Scene,
  Level2Scene,
  Level3Scene,
  ShooterMinigameScene,
  SurvivorScene,
} from '../scenes/PlayScene';

export const phaserConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#11151b',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: WIDTH,
    height: HEIGHT,
  },
  render: { roundPixels: true },
  scene: [
    BootScene,
    MainMenuScene,
    Level1Scene,
    Level2Scene,
    Level3Scene,
    ShooterMinigameScene,
    SurvivorScene,
  ],
};
