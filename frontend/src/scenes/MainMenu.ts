import Phaser from 'phaser'
import type { Bridge } from '../services/websocket-bridge.ts'

export class MainMenu extends Phaser.Scene {
  private readonly bridge: ReturnType<typeof Bridge>

  constructor(bridge: ReturnType<typeof Bridge>) {
    super({ key: 'MainMenu' })
    this.bridge = bridge
  }

  create() {
    this.add.text(400, 100, 'Pilferheim').setOrigin(0.5)

    const unsubscribe = this.bridge.subscribe((message) => {
      console.log('MainMenu received:', message)
    })

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe)
  }
}
