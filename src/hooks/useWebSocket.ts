import { useEffect, useRef, useState, useCallback } from 'react';
import { WSMessage, DeviceState, DeviceRole } from '../types';

export function useWebSocket(role: DeviceRole, deviceId: string, pairingCode?: string, pairedWith?: string) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [remoteState, setRemoteState] = useState<Partial<DeviceState>>({});
  const [lastNotification, setLastNotification] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      setIsConnected(true);
      ws.send(JSON.stringify({ type: 'register', deviceId, role, pairingCode, pairedWith }));
    };

    ws.onmessage = (event) => {
      const data: any = JSON.parse(event.data);
      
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
    };

    ws.onclose = () => setIsConnected(false);
    setSocket(ws);

    return () => ws.close();
  }, [role, deviceId, pairingCode, pairedWith]);

  const sendMessage = useCallback((message: WSMessage) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, [socket]);

  return { sendMessage, remoteState, lastNotification, isConnected, error };
}
