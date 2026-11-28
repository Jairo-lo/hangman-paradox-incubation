import Phaser from 'phaser';
import type { GameApp } from '../GameApp';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenuScene');
  }
  create(): void {
    const app = this.registry.get('app') as GameApp;
    app.showMenu();
  }
}
