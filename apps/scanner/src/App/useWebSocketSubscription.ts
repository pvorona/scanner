import { useContext, useEffect } from 'react';
import type { GetScannerResultParams } from './types';
import { WebSocketConnectionContext } from './WebSocketConnectionContext';

export function useWebSocketSubscription(filter: GetScannerResultParams) {
  const ws = useContext(WebSocketConnectionContext);

  useEffect(() => {
    if (!ws) {
      console.log('WebSocket connection not found');

      return;
    }

    ws.send({
      event: 'scanner-filter',
      data: filter,
    });

    return () => {
      ws.send({
        event: 'unsubscribe-scanner-filter',
        data: filter,
      });
    };
  }, [ws, filter]);
}
