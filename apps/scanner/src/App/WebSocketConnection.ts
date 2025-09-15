import type {
  OutgoingWebSocketMessage,
  IncomingWebSocketMessage,
} from './types';

const WS_URL = 'wss://api-rs.dexcelerate.com/ws';

export class WebSocketConnection {
  private ws: WebSocket;
  private isScheduledToClose = false;
  private queue: OutgoingWebSocketMessage[] = [];
  private messageListeners = new Set<
    (message: IncomingWebSocketMessage) => void
  >();

  constructor() {
    this.ws = new WebSocket(WS_URL);
    this.ws.addEventListener('open', () => {
      if (this.isScheduledToClose) {
        console.log('WebSocket is open, but scheduled to close, closing');

        this.ws.close();

        return;
      }

      for (const message of this.queue) {
        console.log('WebSocket is open, sending messages from queue', message);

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
      console.log('WebSocket is connecting, storing message in queue', message);
      this.queue.push(message);

      return;
    }

    console.log('WebSocket is open, sending message', message);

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
