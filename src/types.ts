export type DeviceRole = 'parent' | 'child';

export interface DeviceState {
  deviceId: string;
  role: DeviceRole;
  childName: string;
  childAvatar: string;
  battery: number;
  location: { lat: number; lng: number } | null;
  isLocked: boolean;
  screenTimeUsed: number; // in minutes
  screenTimeLimit: number; // in minutes
  notifications: AppNotification[];
  isCameraActive: boolean;
  isMicActive: boolean;
  isScreenActive: boolean;
}

export interface AppNotification {
  id: string;
  app: string;
  content: string;
  timestamp: number;
}

export type WSMessage = 
  | { type: 'register'; deviceId: string; role: DeviceRole; pairingCode?: string; pairedWith?: string }
  | { type: 'update_state'; state: Partial<DeviceState> }
  | { type: 'command'; command: 'lock' | 'unlock' | 'alarm' | 'start_camera' | 'stop_camera' | 'start_mic' | 'stop_mic' | 'start_screen' | 'stop_screen' | 'unpair' }
  | { type: 'notification'; notification: AppNotification }
  | { type: 'pair_request'; code: string }
  | { type: 'pair_success' }
  | { type: 'error'; message: string };
