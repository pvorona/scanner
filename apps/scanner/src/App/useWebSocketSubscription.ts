import { useCallback, useEffect } from 'react';
import type {
  GetScannerResultParams,
  IncomingWebSocketMessage,
  OutgoingWebSocketMessage,
} from './types';
import { useStateRef } from './useStateRef';

const WS_URL = 'wss://api-rs.dexcelerate.com/ws';

function useWebSocket({
  // onOpen,
  onMessage,
}: {
  // onOpen: (send: (message: OutgoingWebSocketMessage) => void) => void;
  onMessage: (message: IncomingWebSocketMessage) => void;
}) {
  // const onOpenRef = useStateRef(onOpen);
  const onMessageRef = useStateRef(onMessage);

  useEffect(() => {
    let isMounted = true;

    const ws = new WebSocket(WS_URL);

    ws.addEventListener('open', () => {
      if (!isMounted) {
        ws.close();

        return;
      }

      onOpenRef.current((message) => {
        ws.send(JSON.stringify(message));
      });
    });

    ws.addEventListener('message', (event) => {
      const data = JSON.parse(event.data) as IncomingWebSocketMessage;

      onMessageRef.current(data);
    });

    return () => {
      isMounted = false;

      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [onOpenRef, onMessageRef]);

  return send;
}

export function useWebSocketSubscription(filter: GetScannerResultParams) {
  const send = useWebSocket({
    // onOpen: useCallback(
    //   (send) => {
    //     send({
    //       event: 'scanner-filter',
    //       data: filter,
    //     });
    //   },
    //   [filter]
    // ),
    onMessage: useCallback((message) => {
      console.log('message', message);

      // if (message.event === '')
    }, []),
  });

  useEffect(() => {
    send({
      event: 'scanner-filter',
      data: filter,
    });

    return () => {
      send({
        event: 'unsubscribe-scanner-filter',
        data: filter,
      });
    };
  }, [send, filter]);
}
