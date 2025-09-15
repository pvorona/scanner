import { useEffect } from 'react';
import type { IncomingWebSocketMessage } from './types';

const subscribeMessage = {
  event: 'scanner-filter',
  data: {
    rankBy: 'volume', // or "age"
    // chain: 'SOL',
    // isNotHP: true,
  },
};

const WS_URL = 'wss://api-rs.dexcelerate.com/ws';

export function useWebSocketSubscription() {
  useEffect(() => {
    let isMounted = true;

    const ws = new WebSocket(WS_URL);

    ws.addEventListener('open', () => {
      if (!isMounted) {
        ws.close();

        return;
      }

      ws.send(JSON.stringify(subscribeMessage));
    });

    ws.addEventListener('message', (event) => {
      const data = JSON.parse(event.data) as IncomingWebSocketMessage;

      console.log('ws', data);
    });

    return () => {
      isMounted = false;

      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);
}
