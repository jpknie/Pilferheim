import Phaser from 'phaser'
import { MainMenu } from './scenes/MainMenu.ts'
import { Bridge } from './services/websocket-bridge.ts'

const startGame = (bridge: ReturnType<typeof Bridge>) => new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 800,
  height: 600,
  scene: new MainMenu(bridge),
})

window.onload = () => {
  const bridge = Bridge({
    onopen: () => {
      console.log('WebSocket connected')
    },
    onclose: () => {
      console.log('WebSocket disconnected')
    },
  })

  startGame(bridge)
  bridge.connect()
}
