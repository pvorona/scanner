import { useState, useEffect } from 'react';
import { WebSocketConnection } from './WebSocketConnection';
import { WebSocketConnectionContext } from './WebSocketConnectionContext';

export function WebSocketConnectionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [ws, setWs] = useState<WebSocketConnection | null>(null);

  useEffect(() => {
    const ws = new WebSocketConnection({
      onMessage: (message) => {
        console.log('message', message);
      },
    });

    console.log('Created WebSocket connection');

    setWs(ws);

    return () => {
      console.log('Closing WebSocket connection');
      ws.close();
    };
  }, []);

  console.log('WebSocket connection provider render', ws);

  return (
    <WebSocketConnectionContext.Provider value={ws}>
      {children}
    </WebSocketConnectionContext.Provider>
  );
}
