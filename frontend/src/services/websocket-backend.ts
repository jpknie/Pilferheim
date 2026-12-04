// Placeholder: vaihda tähän backendin osoite.
const CONNECTION_URL = 'ws://localhost:8080'

const WebSocketBackend = (
  onopen: () => void,
  onmessage: (message: MessageEvent) => void,
  onclose: () => void,
) => {
  let ws: WebSocket | undefined

  return {
    connect: () => {
      if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
        return
      }

      ws = new WebSocket(CONNECTION_URL)
      ws.onopen = onopen
      ws.onmessage = onmessage
      ws.onclose = onclose
    },

    send: (message: string) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        throw new Error('WebSocket connection is not open')
      }

      ws.send(message)
    },
  }
}

export default WebSocketBackend;
