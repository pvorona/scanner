import type {
  OutgoingWebSocketMessage,
  IncomingWebSocketMessage,
} from './App/types';
import { WS_BASE_URL } from './constants';

class WebSocketConnection {
  private ws: WebSocket;
  private isScheduledToClose = false;
  private queue: OutgoingWebSocketMessage[] = [];
  private messageListeners = new Set<
    (message: IncomingWebSocketMessage) => void
  >();

  constructor() {
    this.ws = new WebSocket(WS_BASE_URL);
    this.ws.addEventListener('open', () => {
      if (this.isScheduledToClose) {
        this.ws.close();

        return;
      }

      for (const message of this.queue) {
        this.ws.send(JSON.stringify(message));
      }

      this.queue = [];
    });

    this.ws.addEventListener('message', (event) => {
      const data = JSON.parse(event.data) as IncomingWebSocketMessage;

      for (const listener of this.messageListeners) {
        listener(data);
      }
    });
  }

  onMessage(listener: (message: IncomingWebSocketMessage) => void) {
    this.messageListeners.add(listener);

    return () => {
      this.messageListeners.delete(listener);
    };
  }

  send(message: OutgoingWebSocketMessage) {
    if (this.ws.readyState === WebSocket.CONNECTING) {
      this.queue.push(message);

      return;
    }

    this.ws.send(JSON.stringify(message));
  }

  close() {
    if (this.ws.readyState === WebSocket.CONNECTING) {
      this.isScheduledToClose = true;

      return;
    }

    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }

    throw new Error('WebSocket is not open');
  }
}

export const ws = new WebSocketConnection();
