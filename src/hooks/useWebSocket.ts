import { useEffect, useRef, useState, useCallback } from 'react';
import { WSMessage, DeviceState, DeviceRole } from '../types';

export function useWebSocket(role: DeviceRole, deviceId: string, pairingCode?: string, pairedWith?: string) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [remoteState, setRemoteState] = useState<Partial<DeviceState>>({});
  const [lastNotification, setLastNotification] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      console.log('WS Connected');
      setIsConnected(true);
      setError(null);
      ws.send(JSON.stringify({ type: 'register', deviceId, role, pairingCode, pairedWith }));
      
      // Start heartbeat
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 30000);
    };

    ws.onmessage = (event) => {
      try {
        const data: any = JSON.parse(event.data);
        if (data.type === 'pong') return;
        
        if (data.type === 'update_state') {
          setRemoteState(prev => ({ ...prev, ...data.state }));
        } else if (data.type === 'notification') {
          setLastNotification(data.notification);
        } else if (data.type === 'command') {
          window.dispatchEvent(new CustomEvent('gs-command', { detail: data.command }));
        } else if (data.type === 'pair_success') {
          window.dispatchEvent(new CustomEvent('gs-pair-success', { detail: data.pairedWith }));
        } else if (data.type === 'error') {
          setError(data.message);
          setTimeout(() => setError(null), 3000);
        }
      } catch (e) {
        console.error('Failed to parse message', e);
      }
    };

    ws.onclose = () => {
      console.log('WS Disconnected, retrying...');
      setIsConnected(false);
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      
      // Attempt to reconnect after 3 seconds
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error('WS Error', err);
      ws.close();
    };

    setSocket(ws);
  }, [role, deviceId, pairingCode, pairedWith]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      socket?.close();
    };
  }, [connect]);

  const sendMessage = useCallback((message: WSMessage) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    } else {
      console.warn('Cannot send message: WS not connected');
    }
  }, [socket]);

  return { sendMessage, remoteState, lastNotification, isConnected, error };
}
