import {
  isOutgoingMessage, parseServerMessage,
  type IncomingMessage, type OutgoingMessage,
} from '../protocol/messages.ts';
import WebSocketBackend from './websocket-backend.ts';

export const Bridge = ({
  onopen = () => {},
  onclose = () => {},
}: {
  onopen?: () => void;
  onclose?: () => void;
} = {}) => {
  const subscribers = new Set<(message: IncomingMessage) => void>();

  const backend = WebSocketBackend(
    onopen,
    (event) => {
      const message = parseServerMessage(event.data);
      if (!message) return;

      for (const subscriber of subscribers) {
        subscriber(message);
      }
    },
    onclose,
  );

  return {
    connect: () => {
      backend.connect();
    },

    send: (message: OutgoingMessage) => {
      if (!isOutgoingMessage(message)) {
        throw new Error('Invalid client message');
      }
      backend.send(JSON.stringify(message));
    },

    subscribe: (listener: (message: IncomingMessage) => void) => {
      subscribers.add(listener);

      return () => {
        subscribers.delete(listener);
      };
    },
  };
};
