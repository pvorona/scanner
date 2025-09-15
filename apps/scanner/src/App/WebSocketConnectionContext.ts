import { createContext } from 'react';
import type { WebSocketConnection } from './WebSocketConnection';

export const WebSocketConnectionContext =
  createContext<WebSocketConnection | null>(null);
