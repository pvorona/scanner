import type {
  OutgoingWebSocketMessage,
  IncomingWebSocketMessage,
  ScannerPairsEventPayload,
  PairStatsMsgData,
  TickEventPayload,
  GetScannerResultParams,
  PairSubscriptionMessage,
  PairStatsSubscriptionMessage,
} from './App/types';
import { WS_BASE_URL } from './constants';
import once from 'lodash.once';

type EventType = 'tick' | 'pair-stats' | 'scanner-pairs';

type MessageByType<T extends EventType> = T extends 'tick'
  ? TickEventPayload
  : T extends 'pair-stats'
  ? PairStatsMsgData
  : T extends 'scanner-pairs'
  ? ScannerPairsEventPayload
  : never;

class WebSocketConnection {
  private ws: WebSocket;
  private isScheduledToClose = false;
  private queue: OutgoingWebSocketMessage[] = [];
  private eventTarget = new EventTarget();

  private subscriberCountByScannerFilter = new Map<string, number>();
  private subscriberCountByPair = new Map<string, number>();
  private subscriberCountByPairStats = new Map<string, number>();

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

      this.eventTarget.dispatchEvent(
        new CustomEvent(data.event, { detail: data.data })
      );
    });
  }

  subscribeScannerFilter(data: GetScannerResultParams) {
    const key = JSON.stringify(data);

    const unsubscribe = once(() => {
      this.subscriberCountByScannerFilter.set(
        key,
        (this.subscriberCountByScannerFilter.get(key) ?? 0) - 1
      );

      if (this.subscriberCountByScannerFilter.get(key) === 0) {
        this.subscriberCountByScannerFilter.delete(key);
        this.send({ event: 'unsubscribe-scanner-filter', data });
      }
    });

    if (this.subscriberCountByScannerFilter.has(key)) {
      this.subscriberCountByScannerFilter.set(
        key,
        (this.subscriberCountByScannerFilter.get(key) ?? 0) + 1
      );

      return unsubscribe;
    }

    this.subscriberCountByScannerFilter.set(key, 1);
    this.send({ event: 'scanner-filter', data });

    return unsubscribe;
  }

  subscribePair(data: PairSubscriptionMessage['data']) {
    const key = JSON.stringify(data);

    const unsubscribe = once(() => {
      this.subscriberCountByPair.set(
        key,
        (this.subscriberCountByPair.get(key) ?? 0) - 1
      );

      if (this.subscriberCountByPair.get(key) === 0) {
        this.subscriberCountByPair.delete(key);
        this.send({ event: 'unsubscribe-pair', data });
      }
    });

    if (this.subscriberCountByPair.has(key)) {
      this.subscriberCountByPair.set(
        key,
        (this.subscriberCountByPair.get(key) ?? 0) + 1
      );

      return unsubscribe;
    }

    this.subscriberCountByPair.set(key, 1);
    this.send({ event: 'subscribe-pair', data });

    return unsubscribe;
  }

  subscribePairStats(data: PairStatsSubscriptionMessage['data']) {
    const key = JSON.stringify(data);

    const unsubscribe = once(() => {
      this.subscriberCountByPairStats.set(
        key,
        (this.subscriberCountByPairStats.get(key) ?? 0) - 1
      );

      if (this.subscriberCountByPairStats.get(key) === 0) {
        this.subscriberCountByPairStats.delete(key);
        this.send({ event: 'unsubscribe-pair-stats', data });
      }
    });

    if (this.subscriberCountByPairStats.has(key)) {
      this.subscriberCountByPairStats.set(
        key,
        (this.subscriberCountByPairStats.get(key) ?? 0) + 1
      );

      return unsubscribe;
    }

    this.subscriberCountByPairStats.set(key, 1);
    this.send({ event: 'subscribe-pair-stats', data });

    return unsubscribe;
  }

  addEventListener<T extends EventType>(
    type: T,
    listener: (message: MessageByType<T>) => void
  ) {
    function handler(event: Event) {
      listener((event as CustomEvent<MessageByType<T>>).detail);
    }

    this.eventTarget.addEventListener(type, handler);

    return () => {
      this.eventTarget.removeEventListener(type, handler);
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
