import Phaser from 'phaser';
import { phaserConfig } from './phaser/config/PhaserGameConfig';
import { GameApp } from './phaser/GameApp';
import './style.css';

const view = document.querySelector<HTMLElement>('#interface');
if (!view) throw new Error('Interface missing');
const app = new GameApp(view);
document.documentElement.lang = app.settings.language;
const game = new Phaser.Game({
  ...phaserConfig,
  callbacks: {
    preBoot: (instance) => {
      instance.registry.set('app', app);
      app.bind(instance);
    },
  },
});
game.events.once(Phaser.Core.Events.READY, () => {
  game.canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
});
