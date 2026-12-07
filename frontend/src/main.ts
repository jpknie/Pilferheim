import Phaser from 'phaser';
import '@fontsource/unifrakturmaguntia/latin-400.css';
import './style.css';
import { MainMenu } from './scenes/MainMenu.ts';
import { Bridge } from './services/websocket-bridge.ts';

const startGame = (bridge: ReturnType<typeof Bridge>) => new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 800,
  height: 600,
  transparent: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: new MainMenu(bridge),
});

window.onload = () => {
  const status = document.querySelector<HTMLOutputElement>('#backend-status')!;
  const bridge = Bridge({
    onopen: () => {
      status.textContent = 'Backend connected.';
    },
    onclose: () => {
      status.textContent = 'Backend connection closed.';
    },
  });

  startGame(bridge);
  bridge.connect();
};
