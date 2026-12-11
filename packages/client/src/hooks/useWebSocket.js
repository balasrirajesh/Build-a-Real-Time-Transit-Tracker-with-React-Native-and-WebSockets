import { useCallback, useEffect, useRef, useState } from 'react';

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;

/**
 * Calculates exponential backoff delay in milliseconds, capped at 30 seconds.
 */
export function getReconnectDelay(attemptNumber) {
  const attempt = Math.max(0, Number(attemptNumber) || 0);
  return Math.min(MAX_DELAY_MS, BASE_DELAY_MS * Math.pow(2, attempt));
}

export function registerWebSocketGlobals() {
  if (typeof window !== 'undefined') {
    window.getReconnectDelay = getReconnectDelay;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.getReconnectDelay = getReconnectDelay;
  }
}

registerWebSocketGlobals();

/**
 * Manages a persistent WebSocket connection with automatic exponential backoff.
 */
export function useWebSocket(url) {
  const [vehicles, setVehicles] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  const wsRef = useRef(null);
  const attemptRef = useRef(0);
  const timerRef = useRef(null);
  const unmountedRef = useRef(false);

  const clearReconnectTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current || !url) return;

    clearReconnectTimer();
    setConnectionStatus(attemptRef.current > 0 ? 'reconnecting' : 'connecting');

    const socket = new WebSocket(url);
    wsRef.current = socket;

    socket.onopen = () => {
      if (unmountedRef.current) return;
      attemptRef.current = 0;
      setReconnectAttempt(0);
      setConnectionStatus('connected');
    };

    socket.onmessage = (event) => {
      if (unmountedRef.current) return;
      try {
        const parsed = JSON.parse(event.data);
        if (Array.isArray(parsed)) {
          setVehicles(parsed);
        }
      } catch (err) {
        console.warn('Failed to parse WebSocket vehicle payload:', err);
      }
    };

    socket.onerror = () => {
      // Errors trigger onclose, which handles exponential backoff reconnection.
    };

    socket.onclose = () => {
      if (unmountedRef.current) return;

      const delay = getReconnectDelay(attemptRef.current);
      attemptRef.current += 1;
      setReconnectAttempt(attemptRef.current);
      setConnectionStatus('reconnecting');

      timerRef.current = setTimeout(() => {
        connect();
      }, delay);
    };
  }, [clearReconnectTimer, url]);

  useEffect(() => {
    unmountedRef.current = false;
    registerWebSocketGlobals();
    connect();

    return () => {
      unmountedRef.current = true;
      clearReconnectTimer();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [clearReconnectTimer, connect]);

  return { vehicles, connectionStatus, reconnectAttempt };
}
