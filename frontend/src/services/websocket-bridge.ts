// this should bridge all messages between the phaser frontend and the WebSocket backend
// it will listen for messages from both sides and forward them accordingly

import WebSocketBackend from './websocket-backend.ts'

export const ClientMessageType = {
  MOVE: 'move',
  ATTACK: 'attack',
  END_TURN: 'end_turn',
} as const

export const ServerMessageType = {
  TURN_CHANGED: 'turn_changed',
  ENTITY_MOVED: 'entity_moved',
  NARRATIVE: 'narrative',
  ERROR: 'error',
} as const

type Message<T extends string, P> = Readonly<{
  type: T
  payload: Readonly<P>
}>

export type OutgoingMessage =
  | Message<typeof ClientMessageType.MOVE, { x: number; y: number }>
  | Message<typeof ClientMessageType.ATTACK, { targetId: number }>
  | Message<typeof ClientMessageType.END_TURN, Record<string, never>>

export type IncomingMessage =
  | Message<typeof ServerMessageType.TURN_CHANGED, { actorId: number }>
  | Message<typeof ServerMessageType.ENTITY_MOVED, {
      entityId: number
      x: number
      y: number
    }>
  | Message<typeof ServerMessageType.NARRATIVE, { text: string }>
  | Message<typeof ServerMessageType.ERROR, {
      code: string
      message: string
    }>

export const ClientMessages = {
  move: (x: number, y: number) => ({
    type: ClientMessageType.MOVE,
    payload: { x, y },
  } as const satisfies OutgoingMessage),

  attack: (targetId: number) => ({
    type: ClientMessageType.ATTACK,
    payload: { targetId },
  } as const satisfies OutgoingMessage),

  endTurn: () => ({
    type: ClientMessageType.END_TURN,
    payload: {},
  } as const satisfies OutgoingMessage),
} as const

export const Bridge = ({
  onopen = () => {},
  onclose = () => {},
}: {
  onopen?: () => void
  onclose?: () => void
} = {}) => {
  const subscribers = new Set<(message: IncomingMessage) => void>()

  const backend = WebSocketBackend(
    onopen,
    (event) => {
      // Tähän myöhemmin myös saapuvan viestin validointi.
      const message = JSON.parse(event.data) as IncomingMessage

      for (const subscriber of subscribers) {
        subscriber(message)
      }
    },
    onclose,
  )

  return {
    connect: () => {
      backend.connect()
    },

    send: (message: OutgoingMessage) => {
      backend.send(JSON.stringify(message))
    },

    subscribe: (listener: (message: IncomingMessage) => void) => {
      subscribers.add(listener)

      return () => {
        subscribers.delete(listener)
      }
    },
  }
}
