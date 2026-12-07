import Phaser from 'phaser';
import type { Bridge } from '../services/websocket-bridge.ts';

export class MainMenu extends Phaser.Scene {
  private readonly bridge: ReturnType<typeof Bridge>;

  constructor(bridge: ReturnType<typeof Bridge>) {
    super({ key: 'MainMenu' });
    this.bridge = bridge;
  }

  create() {
    const template = document.querySelector<HTMLTemplateElement>('#main-menu-template')!;
    const menu = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const feedback = menu.querySelector<HTMLOutputElement>('.menu-feedback')!;
    const options = menu.querySelectorAll('button');

    for (const option of options) {
      option.addEventListener('click', () => {
        feedback.textContent = `${option.textContent?.trim()} is coming soon.`;
      });
    }

    document.querySelector('#stage')!.append(menu);

    const unsubscribe = this.bridge.subscribe((message) => {
      console.log('MainMenu received:', message);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      menu.remove();
      unsubscribe();
    });
  }
}
